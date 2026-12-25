<?php
/**
 * তৈরি পেজ জমা রাখা।
 * ব্যাগ খালি আর লগইন করা নেই এমন ক্রেতাকে একই পেজ বারবার বানিয়ে দেওয়া লাগে না: একবার বানানো পেজটাই কিছুক্ষণ চলে।
 * ব্যাগ, চেকআউট, অ্যাকাউন্ট, খোঁজা আর admin কখনো জমা হয় না। দাম, স্টক বা লেখা বদলালে সাথে সাথে নতুন করে বানায়।
 * আলাদা cache প্লাগইন চালু থাকলে এটা নিজে থেকে বন্ধ থাকে।
 */
defined( 'ABSPATH' ) || exit;

const NR_KEEP = 3 * HOUR_IN_SECONDS;

function nr_cache_dir() {
	return WP_CONTENT_DIR . '/cache/nooriyah';
}
/** অন্য কোনো পেজ cache চালু আছে কি না। */
function nr_other_cache() {
	return ( defined( 'WP_CACHE' ) && WP_CACHE && file_exists( WP_CONTENT_DIR . '/advanced-cache.php' ) ) || defined( 'LSCWP_V' ) || class_exists( 'WpFastestCache', false );
}
/** এই অনুরোধে জমানো পেজ চলে কি না: ঠিকানা, আর নতুন পেজটা জমা রাখা যায় কি না। */
function nr_cache_slot() {
	$path = (string) ( $_SERVER['REQUEST_URI'] ?? '' );
	if ( 'cli' === PHP_SAPI || 'GET' !== ( $_SERVER['REQUEST_METHOD'] ?? '' ) || is_admin() || wp_doing_ajax() || wp_doing_cron() || ( defined( 'REST_REQUEST' ) && REST_REQUEST ) || strlen( $path ) > 900 ) {
		return null;
	}
	// ব্যাগে কিছু আছে, লগইন করা আছে বা পাসওয়ার্ড দেওয়া পেজ খুলেছেন: সবসময় নিজের পেজ
	foreach ( array_keys( $_COOKIE ) as $c ) {
		if ( preg_match( '/^(wordpress_logged_in|wordpress_sec|wp-postpass|comment_author|woocommerce_(?!recently_viewed)|wp_woocommerce_session)/', (string) $c ) ) {
			return null;
		}
	}
	list( $page, $query ) = array_pad( explode( '?', $path, 2 ), 2, '' );
	if ( preg_match( '#(^|/)(wp-[^/]*|xmlrpc|wc-api|feed)(/|\.php|$)|\.\w{2,4}$#i', $page ) ) {
		return null;
	}
	parse_str( $query, $args );
	// বিজ্ঞাপন থেকে আসা লিংকের বাড়তি অংশ শুধু browser পড়ে, পেজ একই থাকে
	$plain = ! array_filter( array_keys( $args ), function ( $k ) {
		return ! preg_match( '/^(utm_\w+|fbclid|gclid|gbraid|wbraid|dclid|msclkid|ttclid|twclid|igshid|igsh|srsltid|_ga|_gl|mc_[ce]id|h_ad_id|campaign_id|adset_id|ad_id)$/', (string) $k );
	} );
	return $plain ? [ nr_cache_file( is_ssl(), $_SERVER['HTTP_HOST'] ?? '', $page ), '' === $query ] : null;
}
function nr_cache_file( $ssl, $host, $page ) {
	return nr_cache_dir() . '/' . md5( ( $ssl ? 's' : '' ) . strtolower( $host ) . rawurldecode( $page ) . wp_salt( 'nonce' ) ) . '.html';
}

function nr_cache_clear() {
	foreach ( glob( nr_cache_dir() . '/*.{html,tmp}', GLOB_BRACE ) ?: [] as $f ) {
		@unlink( $f ); // phpcs:ignore
	}
	nr_warm_soon( 20 );
}
function nr_page_cache() {
	return nr_opt( 'page_cache' ) && ! nr_other_cache();
}

/**
 * পেজগুলো আগেভাগে বানিয়ে রাখা, যাতে প্রথম ক্রেতাকেও দাঁড়াতে না হয়।
 * পেছনে WP-Cron-এ চলে: হোম, দোকান, ক্যাটাগরি আর সব পণ্য, একবারে কয়েকটা করে।
 */
function nr_warm_soon( $after ) {
	if ( nr_page_cache() ) {
		$next = wp_next_scheduled( 'nr_warm' );
		if ( ! $next || $next > time() + $after ) {
			wp_clear_scheduled_hook( 'nr_warm' );
			wp_schedule_single_event( time() + $after, 'nr_warm' );
		}
	} else {
		wp_clear_scheduled_hook( 'nr_warm' );
	}
}
function nr_warm_key() {
	return substr( md5( wp_salt( 'nonce' ) . 'warm' ), 0, 16 );
}
function nr_warm_urls() {
	$urls = [ home_url( '/' ) ];
	if ( function_exists( 'nr_catalog' ) ) {
		$urls[] = nr_shop_url();
		$urls   = array_merge( $urls, array_column( nr_cats(), 'url' ) );
		foreach ( nr_items() as $i ) {
			$urls[] = $i['sizes'][0]['url'];
		}
	}
	return array_values( array_unique( array_filter( $urls, 'is_string' ) ) );
}
add_action( 'nr_warm', function () {
	if ( ! nr_page_cache() ) {
		return;
	}
	$end   = time() + 25;
	$fresh = time() - HOUR_IN_SECONDS;
	$wait  = HOUR_IN_SECONDS;
	foreach ( nr_warm_urls() as $url ) {
		$u    = wp_parse_url( $url );
		$file = nr_cache_file( 'https' === $u['scheme'], $u['host'] . ( isset( $u['port'] ) ? ":{$u['port']}" : '' ), $u['path'] ?? '/' );
		$made = @filemtime( $file ); // phpcs:ignore
		if ( $made && $made > $fresh && wp_date( 'Ymd', $made ) === wp_date( 'Ymd' ) ) {
			continue;
		}
		if ( time() > $end ) {
			$wait = 30; // বাকিগুলো পরের বারে, server-এ একসাথে চাপ না দিয়ে
			break;
		}
		$got = wp_remote_get( $url, [ 'timeout' => 15, 'redirection' => 0, 'headers' => [ 'X-Nooriyah-Warm' => nr_warm_key() ], 'sslverify' => apply_filters( 'https_local_ssl_verify', false ) ] );
		if ( is_wp_error( $got ) ) {
			break; // server নিজের পেজ খুলতে পারে না: ক্রেতা খুললে তখনই জমা হবে
		}
	}
	nr_warm_soon( $wait );
} );
add_action( 'init', function () {
	if ( ! wp_doing_cron() && nr_page_cache() && ! wp_next_scheduled( 'nr_warm' ) ) {
		nr_warm_soon( 60 );
	}
} );

/** একবারের কাজে অনেক কিছু বদলালেও শেষে একবারই মোছা হয়। */
function nr_cache_stale() {
	static $once = false;
	if ( ! $once ) {
		$once = true;
		add_action( 'shutdown', 'nr_cache_clear', 9999 );
	}
}
foreach ( [
	'woocommerce_new_product', 'woocommerce_update_product', 'woocommerce_new_product_variation', 'woocommerce_update_product_variation', 'woocommerce_product_set_stock_status', 'woocommerce_variation_set_stock_status', 'woocommerce_settings_saved', 'woocommerce_scheduled_sales',
	'trashed_post', 'untrashed_post', 'deleted_post', 'edited_term', 'created_term', 'delete_term', 'wp_update_nav_menu', 'customize_save_after', 'update_option_theme_mods_' . get_option( 'stylesheet' ), 'switch_theme', 'after_switch_theme', 'activated_plugin', 'deactivated_plugin', 'upgrader_process_complete', 'permalink_structure_changed', 'update_option_sidebars_widgets',
	'comment_post', 'transition_comment_status', 'elementor/core/files/clear_cache',
] as $nr_hook ) {
	add_action( $nr_hook, 'nr_cache_stale', 99, 0 );
}
add_action( 'save_post', function ( $id, $post ) {
	if ( ! wp_is_post_revision( $id ) && 'auto-draft' !== $post->post_status && ( is_post_type_viewable( $post->post_type ) || in_array( $post->post_type, [ 'elementor_library', 'wp_block' ], true ) ) ) {
		nr_cache_stale();
	}
}, 99, 2 );
// Settings-এর যেকোনো পাতা সেভ করলে (নাম, হোম পেজ, প্লাগইনের সেটিং)
add_action( 'updated_option', function ( $name ) {
	if ( 'POST' === ( $_SERVER['REQUEST_METHOD'] ?? '' ) && ! wp_doing_ajax() && ! wp_doing_cron() && current_user_can( 'manage_options' ) && ! preg_match( '/^_|^cron$|transient|^nooriyah_|^action_scheduler|_version$/', $name ) ) {
		nr_cache_stale();
	}
}, 99 );

function nr_cache_start() {
	if ( ! nr_page_cache() ) {
		return;
	}
	$slot = nr_cache_slot();
	if ( ! $slot ) {
		return;
	}
	list( $file, $can_store ) = $slot;

	$made = ( $_SERVER['HTTP_X_NOORIYAH_WARM'] ?? '' ) === nr_warm_key() ? 0 : @filemtime( $file ); // phpcs:ignore
	// theme বা দিন বদলালে পুরোনো পেজ চলে না (প্রি-অর্ডারের তারিখ দিন ধরে চলে)
	if ( $made && $made > time() - NR_KEEP && $made >= filemtime( NR_DIR . '/style.css' ) && wp_date( 'Ymd', $made ) === wp_date( 'Ymd' ) ) {
		$html = file_get_contents( $file ); // phpcs:ignore
		if ( $html && false !== strpos( substr( $html, -200 ), '</html>' ) ) {
			header_remove( 'Pragma' );
			header_remove( 'Expires' );
			header( 'Content-Type: text/html; charset=UTF-8' );
			header( 'Cache-Control: no-cache' );
			header( 'X-Nooriyah: ready' );
			echo $html; // phpcs:ignore
			// WordPress পুরোটা চালু হয়নি, তাই প্লাগইনের শেষের কাজগুলোও চলবে না। শুধু সময় ধরে করা কাজগুলো চালু রাখা।
			remove_all_actions( 'shutdown' );
			if ( function_exists( 'fastcgi_finish_request' ) ) {
				fastcgi_finish_request();
			}
			if ( ! defined( 'DISABLE_WP_CRON' ) || ! DISABLE_WP_CRON ) {
				spawn_cron();
			}
			exit;
		}
	}
	if ( $can_store ) {
		ob_start( function ( $html ) use ( $file ) {
			nr_cache_store( $file, $html );
			return $html;
		} );
	}
}

/** পেজটা সবার জন্য একই হলে তবেই রাখা। */
function nr_cache_store( $file, $html ) {
	if ( 200 !== http_response_code() || ! did_action( 'wp_footer' ) || is_user_logged_in() || ( defined( 'DONOTCACHEPAGE' ) && DONOTCACHEPAGE ) || false === strpos( substr( $html, -200 ), '</html>' ) ) {
		return;
	}
	if ( is_404() || is_search() || is_preview() || is_customize_preview() || is_feed() || post_password_required() || ( function_exists( 'is_cart' ) && ( is_cart() || is_checkout() || is_account_page() || ( WC()->cart && ! WC()->cart->is_empty() ) || wc_notice_count() ) ) ) {
		return;
	}
	foreach ( headers_list() as $h ) {
		if ( preg_match( '/^Set-Cookie:\s*(woocommerce_(?!recently_viewed)|wp_woocommerce|wordpress_)|^Content-Type:(?!\s*text\/html)|^Location:/i', $h ) ) {
			return;
		}
	}
	// PixelYourSite-এর এই সেটিং বন্ধ থাকলে প্রতি ক্রেতার event নম্বর server বানায়, তখন জমানো পেজে বিজ্ঞাপনের হিসাব ভুল হতো
	if ( strpos( $html, 'pysOptions' ) && ! strpos( $html, '"ajaxForServerStaticEvent":"1"' ) && strpos( $html, '"serverApiEnabled":true' ) ) {
		update_option( 'nooriyah_cache_note', time(), false );
		return;
	}
	$dir = dirname( $file );
	if ( ! is_dir( $dir ) && ! wp_mkdir_p( $dir ) ) {
		return;
	}
	if ( ! file_exists( "$dir/index.php" ) ) {
		file_put_contents( "$dir/index.php", "<?php\n" ); // phpcs:ignore
	}
	$tmp = "$file." . wp_rand() . '.tmp';
	if ( file_put_contents( $tmp, $html ) ) { // phpcs:ignore
		rename( $tmp, $file ); // phpcs:ignore
	}
}

nr_cache_start();
