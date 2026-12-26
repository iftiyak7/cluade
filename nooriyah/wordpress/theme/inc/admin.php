<?php
/** দোকানদারের জন্য: পণ্যে বাড়তি ঘর আর Appearance > NOORIYAH সেটআপ। */
defined( 'ABSPATH' ) || exit;
if ( ! is_admin() ) {
	return;
}

/* ── পণ্য: "NOORIYAH" ট্যাব ── */
add_filter( 'woocommerce_product_data_tabs', function ( $t ) {
	$t['nooriyah'] = [ 'label' => 'NOORIYAH', 'target' => 'nr_product', 'class' => [], 'priority' => 15 ];
	return $t;
} );
add_action( 'woocommerce_product_data_panels', function () {
	global $post;
	$k    = nr_known_product( wc_get_product( $post->ID ) );
	$text = nr_known( 'families' )[ $k['family'] ?? '' ] ?? [];
	$hint = function ( $v ) {
		return $v ? 'খালি রাখলে দেখায়: ' . $v : 'খালি রাখলে এই ঘরটা পেজে দেখাবে না।';
	};
	echo '<div id="nr_product" class="panel woocommerce_options_panel hidden"><div class="options_group">';
	woocommerce_wp_text_input( [ 'id' => '_nooriyah_family', 'label' => 'একই পণ্যের নাম', 'placeholder' => ! empty( $k['size'] ) ? $text['name'] : '', 'description' => 'এক পণ্যের কয়েক সাইজ যদি আলাদা আলাদা পণ্য হিসেবে থাকে, সবগুলোতে হুবহু একই নাম দিন। দোকানে আলাদা কার্ডই থাকে, আর পণ্যের পেজে এক সাইজ থেকে আরেক সাইজে যাওয়া যায়।' ] );
	woocommerce_wp_text_input( [ 'id' => '_nooriyah_size', 'label' => 'সাইজ', 'placeholder' => $k['size'] ?? '৫০০ গ্রাম', 'description' => 'শুধু Simple product-এর জন্য।' ] );
	woocommerce_wp_select( [ 'id' => '_nooriyah_lab', 'label' => 'ল্যাবে পরীক্ষিত', 'options' => [ '' => empty( $text['lab'] ) ? 'না' : 'হ্যাঁ (আগে থেকে)', 'yes' => 'হ্যাঁ, রিপোর্ট আছে', 'no' => 'না' ], 'description' => 'শুধু রিপোর্ট হাতে থাকলে "হ্যাঁ" দিন।' ] );
	echo '</div>';
	nr_pre_fields( $post->ID );
	echo '<div class="options_group">';
	foreach ( nr_fact_names() as $f => $label ) {
		woocommerce_wp_textarea_input( [ 'id' => "_nooriyah_$f", 'label' => $label, 'rows' => 2, 'description' => $hint( $text['facts'][ $f ] ?? '' ) ] );
	}
	echo '</div><div class="options_group">';
	$made = nr_item( $post->ID );
	$now  = function ( $v ) {
		return $v && ! nr_isbn( $v ) ? 'খালি রাখলে দেখায়: ' . $v : 'খালি রাখলে English পেজেও বাংলাটাই দেখায়।';
	};
	woocommerce_wp_text_input( [ 'id' => '_nooriyah_en_name', 'label' => 'English নাম', 'description' => $now( $made['en'] ?? '' ) ] );
	woocommerce_wp_textarea_input( [ 'id' => '_nooriyah_en_short', 'label' => 'English-এ এক লাইনের কথা', 'rows' => 2, 'description' => $now( $made['en_short'] ?? '' ) ] );
	woocommerce_wp_textarea_input( [ 'id' => '_nooriyah_en_more', 'label' => 'English-এ বিস্তারিত', 'rows' => 4, 'description' => 'খালি রাখলে English পেজে "বিস্তারিত" অংশটা থাকে না।' ] );
	echo '<p class="form-field">কোনো ঘর একেবারে লুকাতে চাইলে সেখানে শুধু একটা - লিখুন।</p></div></div>';
} );
add_action( 'woocommerce_admin_process_product_object', function ( $p ) {
	// nonce আর অনুমতি WooCommerce আগেই দেখে নেয়
	nr_pre_save( $p );
	foreach ( array_merge( [ 'family', 'size', 'lab', 'find', 'en_name', 'en_short', 'en_more' ], array_keys( nr_fact_names() ) ) as $f ) {
		if ( isset( $_POST[ "_nooriyah_$f" ] ) ) { // phpcs:ignore
			$v = sanitize_textarea_field( wp_unslash( $_POST[ "_nooriyah_$f" ] ) ); // phpcs:ignore
			'' === $v ? $p->delete_meta_data( "_nooriyah_$f" ) : $p->update_meta_data( "_nooriyah_$f", $v );
		}
	}
} );

/* ── থিম চালু করার পরে একটা খবর ── */
add_action( 'admin_notices', function () {
	if ( current_user_can( 'edit_theme_options' ) && ! get_option( 'nooriyah_setup_seen' ) && 'appearance_page_nooriyah' !== get_current_screen()->id ) {
		echo '<div class="notice notice-info"><p><b>NOORIYAH থিম চালু হয়েছে।</b> বাকি কাজগুলো একবার দেখে নিন: <a href="' . esc_url( admin_url( 'themes.php?page=nooriyah' ) ) . '">NOORIYAH সেটআপ</a></p></div>';
	}
} );
add_action( 'admin_menu', function () {
	add_theme_page( 'NOORIYAH সেটআপ', 'NOORIYAH সেটআপ', 'edit_theme_options', 'nooriyah', 'nr_setup_page' );
} );

add_action( 'admin_post_nooriyah', function () {
	if ( ! current_user_can( 'edit_theme_options' ) || ! current_user_can( 'publish_pages' ) ) {
		wp_die( 'এই কাজের অনুমতি নেই।' );
	}
	check_admin_referer( 'nooriyah' );
	$do = sanitize_key( $_POST['do'] ?? '' );
	if ( 'pages' === $do ) {
		nr_make_pages( array_keys( nr_made_pages() ) );
	} elseif ( 'fresh' === $do && function_exists( 'nr_forget_catalog' ) ) {
		nr_forget_catalog();
	} elseif ( 'english' === $do ) {
		$rows = [];
		foreach ( nr_lines( sanitize_textarea_field( wp_unslash( $_POST['lines'] ?? '' ) ) ) as $bangla => $english ) {
			$rows[] = "$bangla = $english";
		}
		update_option( 'nooriyah_english', implode( "\n", $rows ), false );
		// যেগুলো এইমাত্র লেখা হলো সেগুলো আর বাকির তালিকায় নেই
		$known = nr_lines( implode( "\n", $rows ) );
		update_option( 'nooriyah_english_left', array_values( array_filter( (array) get_option( 'nooriyah_english_left', [] ), function ( $t ) use ( $known ) {
			return ! isset( $known[ $t ] );
		} ) ), false );
		if ( function_exists( 'nr_forget_catalog' ) ) {
			nr_forget_catalog();
		}
	} elseif ( 'left' === $do ) {
		delete_option( 'nooriyah_english_left' );
	}
	$wrong = '';
	if ( in_array( $do, [ 'home', 'unhome' ], true ) && function_exists( 'nr_home_make' ) ) {
		$wrong = 'home' === $do ? nr_home_make() : nr_home_undo();
	} elseif ( in_array( $do, [ 'free', 'unfree' ], true ) && function_exists( 'nr_free_save' ) ) {
		$wrong = 'free' === $do ? nr_free_save( $_POST ) : '';
		if ( 'unfree' === $do ) {
			set_theme_mod( 'nr_free_on', false );
		}
		// ক্রেতার ব্যাগে জমা থাকা আগের চার্জ যেন না চলে
		WC_Cache_Helper::get_transient_version( 'shipping', true );
	}
	if ( in_array( $do, [ 'points', 'unpoints' ], true ) && function_exists( 'nr_points_save' ) ) {
		$wrong = 'points' === $do ? nr_points_save( $_POST ) : '';
		if ( 'unpoints' === $do ) {
			set_theme_mod( 'nr_pt_on', false );
		}
	}
	set_transient( 'nooriyah_wrong_' . get_current_user_id(), $wrong, 60 );
	nr_cache_stale();
	if ( 'home' === $do && ! $wrong && ! empty( $_POST['open'] ) ) {
		wp_safe_redirect( admin_url( 'post.php?post=' . (int) get_option( 'page_on_front' ) . '&action=elementor' ) );
		exit;
	}
	wp_safe_redirect( admin_url( 'themes.php?page=nooriyah&done=' . ( $wrong ? 'wrong' : $do ) ) );
	exit;
} );
/** থিমের নিজের পেজগুলো: নাম আর ঠিকানা। */
function nr_made_pages() {
	return [ 'verify' => [ 'যাচাই ও ফেরত', 'jachai' ], 'about' => [ 'আমাদের কথা', 'amader-kotha' ], 'contact' => [ 'যোগাযোগ', 'jogajog' ], 'track' => [ 'অর্ডার ট্র্যাক', 'track-order' ], 'complaint' => [ 'অভিযোগ জানান', 'complaint' ] ];
}
function nr_make_pages( $keys ) {
	foreach ( array_intersect_key( nr_made_pages(), array_flip( $keys ) ) as $k => $x ) {
		if ( ! nr_template_page( $k ) ) {
			wp_insert_post( [ 'post_type' => 'page', 'post_status' => 'publish', 'post_title' => $x[0], 'post_name' => $x[1], 'page_template' => "templates/$k.php", 'comment_status' => 'closed' ] );
		}
	}
}
// ট্র্যাক আর অভিযোগের পেজ দুটো থিম বসানোর পরে একবার নিজে থেকেই তৈরি হয়। পরে মুছে দিলে আর ফিরে আসে না।
add_action( 'admin_init', function () {
	if ( class_exists( 'WooCommerce' ) && ! wp_doing_ajax() && ! get_option( 'nooriyah_help_pages' ) && current_user_can( 'publish_pages' ) && current_user_can( 'edit_theme_options' ) ) {
		update_option( 'nooriyah_help_pages', 1, false );
		nr_make_pages( [ 'track', 'complaint' ] );
	}
} );
function nr_template_page( $key ) {
	$ids = get_posts( [ 'post_type' => 'page', 'post_status' => 'publish', 'numberposts' => 1, 'fields' => 'ids', 'meta_key' => '_wp_page_template', 'meta_value' => "templates/$key.php" ] );
	return $ids ? $ids[0] : 0;
}

/** হোম একজন নতুন ক্রেতার মতো খুলে দেখা: page cache আটকায় এমন কিছু আছে কি না। */
function nr_check_home() {
	$t = microtime( true );
	$r = wp_remote_get( home_url( '/' ), [ 'timeout' => 20, 'sslverify' => false, 'headers' => [ 'Accept' => 'text/html' ] ] );
	if ( is_wp_error( $r ) ) {
		return [ 'error' => $r->get_error_message() ];
	}
	$names = [];
	foreach ( wp_remote_retrieve_cookies( $r ) as $c ) {
		$names[] = $c->name;
	}
	return [ 'time' => microtime( true ) - $t, 'code' => wp_remote_retrieve_response_code( $r ), 'cookies' => $names, 'cache' => (string) wp_remote_retrieve_header( $r, 'cache-control' ), 'ready' => (bool) wp_remote_retrieve_header( $r, 'x-nooriyah' ), 'kb' => strlen( wp_remote_retrieve_body( $r ) ) / 1024 ];
}

/** চালু প্লাগইনের মধ্যে কে session_start() ডাকে। শুধু পড়ে, কিছু বদলায় না। */
function nr_who_starts_session() {
	$found = [];
	$names = get_plugins();
	$stop  = microtime( true ) + 25;
	foreach ( (array) get_option( 'active_plugins' ) as $file ) {
		$dir   = dirname( WP_PLUGIN_DIR . "/$file" );
		$files = WP_PLUGIN_DIR === $dir ? [ WP_PLUGIN_DIR . "/$file" ] : new RecursiveIteratorIterator( new RecursiveDirectoryIterator( $dir, FilesystemIterator::SKIP_DOTS ) );
		foreach ( $files as $f ) {
			$f = (string) $f;
			if ( microtime( true ) > $stop ) {
				return [ $found, false ];
			}
			if ( '.php' === substr( $f, -4 ) && is_readable( $f ) && filesize( $f ) < 1500000 && preg_match( '/^(?!\s*(?:\*|\/\/|#)).*\bsession_start\s*\(/m', file_get_contents( $f ) ) ) { // phpcs:ignore
				$found[ $names[ $file ]['Name'] ?? $file ][] = str_replace( WP_PLUGIN_DIR . '/', '', $f );
			}
		}
	}
	return [ $found, true ];
}

/** English অংশ: কী বাংলায় রয়ে গেছে আর নিজের অনুবাদ লেখার জায়গা। */
function nr_setup_english( $form ) {
	echo '<h2>English ভার্সন</h2>';
	if ( ! nr_has_english() ) {
		echo '<p>' . ( nr_translator() ? esc_html( nr_translator() ) . ' প্লাগইন চালু আছে, তাই থিমের নিজের English বন্ধ। থিমেরটা চাইলে ওই প্লাগইন বন্ধ করুন।' : ( nr_opt( 'english' ) ? 'Settings > Permalinks থেকে "Post name" বেছে নিলে চালু হবে।' : 'Customize > NOORIYAH > দোকানের তথ্য থেকে বন্ধ করা আছে।' ) ) . '</p>';
		return;
	}
	$todo = [];
	foreach ( nr_items() as $i ) {
		if ( nr_isbn( $i['en'] ) || nr_isbn( $i['en_short'] ) ) {
			$todo[] = '<a href="' . esc_url( get_edit_post_link( $i['sizes'][0]['page'] ) ) . '">' . esc_html( $i['name'] ) . '</a>';
		}
	}
	$left = (array) get_option( 'nooriyah_english_left', [] );
	echo '<p style="max-width:900px">চালু আছে: <a href="' . esc_url( home_url( '/en/' ) ) . '">' . esc_html( home_url( '/en/' ) ) . '</a>। দাম, স্টক আর অর্ডার দুই ভাষায় একই। নতুন বাংলা লেখা যোগ করলে তার English এখানে লিখে দিন, না দিলে সেটুকু বাংলাতেই দেখায়।</p>';
	if ( $todo ) {
		echo '<p style="max-width:900px"><b>English নাম বা এক লাইনের কথা বাকি:</b> ' . implode( ', ', $todo ) . '</p>'; // phpcs:ignore
	}
	echo '<form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '" style="max-width:900px">';
	wp_nonce_field( 'nooriyah' );
	echo '<input type="hidden" name="action" value="nooriyah"><input type="hidden" name="do" value="english"><label for="nr-lines"><b>আপনার নিজের অনুবাদ</b>, প্রতি লাইনে একটা: <code>বাংলা লেখা = English text</code></label><textarea id="nr-lines" name="lines" rows="8" class="large-text">' . esc_textarea( get_option( 'nooriyah_english', '' ) ) . '</textarea>';
	if ( $left ) {
		echo '<details style="margin:0 0 12px"><summary>English পেজে বাংলায় দেখা গেছে ' . esc_html( nr_bn( count( $left ) ) ) . 'টা লেখা</summary><p>দরকারি লাইনগুলো উপরে কপি করে = এর পরে English লিখুন।</p><textarea rows="8" class="large-text" readonly>' . esc_textarea( implode( " = \n", $left ) . ' = ' ) . '</textarea></details>';
	} else {
		echo '<p>লগইন থাকা অবস্থায় English পেজগুলো ঘুরে দেখুন, কোনো লেখা বাংলায় রয়ে গেলে তার তালিকা এখানে আসবে।</p>';
	}
	echo '<button class="button button-primary">অনুবাদ সেভ করুন</button></form><p></p>';
	if ( $left ) {
		$form( 'left', 'বাংলার তালিকাটা মুছে নতুন করে শুরু করুন' );
	}
}

function nr_setup_page() {
	update_option( 'nooriyah_setup_seen', 1, false );
	$row = function ( $ok, $title, $text ) {
		$mark = [ 'yes' => [ '#09784e', 'ঠিক আছে' ], 'todo' => [ '#b45309', 'কাজ বাকি' ], 'info' => [ '#475569', 'জেনে রাখুন' ] ][ $ok ];
		echo '<tr><td style="width:110px"><b style="color:' . esc_attr( $mark[0] ) . '">' . esc_html( $mark[1] ) . '</b></td><td><b>' . esc_html( $title ) . '</b><br>' . wp_kses_post( $text ) . '</td></tr>';
	};
	$form = function ( $do, $label, $class = 'button' ) {
		echo '<form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '" style="display:inline-block;margin:0 8px 8px 0">';
		wp_nonce_field( 'nooriyah' );
		echo '<input type="hidden" name="action" value="nooriyah"><input type="hidden" name="do" value="' . esc_attr( $do ) . '"><button class="' . esc_attr( $class ) . '">' . esc_html( $label ) . '</button></form>';
	};
	$link = function ( $path, $label ) {
		return '<a href="' . esc_url( admin_url( $path ) ) . '">' . esc_html( $label ) . '</a>';
	};
	echo '<div class="wrap"><h1>NOORIYAH সেটআপ</h1>';
	if ( ! empty( $_GET['done'] ) ) { // phpcs:ignore
		$wrong = 'wrong' === $_GET['done'] ? get_transient( 'nooriyah_wrong_' . get_current_user_id() ) : ''; // phpcs:ignore
		if ( $wrong ) {
			echo '<div class="notice notice-error"><p>' . esc_html( $wrong ) . '</p></div>';
		} elseif ( 'home' === $_GET['done'] && nr_built_home() ) { // phpcs:ignore
			echo '<div class="notice notice-success"><p>হয়ে গেছে। নতুন হোম এখন Elementor-এ: <a href="' . esc_url( nr_edit_home_url() ) . '">খুলে দেখুন</a>। আগের হোমটা Pages-এ "পুরোনো হোম (ব্যাকআপ)" নামে খসড়া হয়ে আছে।</p></div>';
		} else {
			echo '<div class="notice notice-success"><p>হয়ে গেছে।</p></div>';
		}
	}
	echo '<table class="widefat striped" style="max-width:900px;margin:16px 0"><tbody>';
	if ( ! function_exists( 'nr_catalog' ) ) {
		$row( 'todo', 'WooCommerce', 'WooCommerce চালু নেই। আগে ' . $link( 'plugins.php', 'Plugins' ) . ' থেকে চালু করুন।' );
		echo '</tbody></table></div>';
		return;
	}
	$c     = nr_catalog();
	$cards = count( nr_items() );
	$none  = array_filter( nr_items(), function ( $i ) {
		return ! $i['cat'];
	} );
	$row( 'yes', 'পণ্য', 'WooCommerce-এর ' . nr_bn( count( $c['map'] ) ) . 'টা পণ্য দোকানে ' . nr_bn( $cards ) . 'টা কার্ডে দেখাচ্ছে। দাম বা স্টক বদলাতে ' . $link( 'edit.php?post_type=product', 'Products' ) . '।' );
	if ( $none ) {
		$row( 'info', 'তাক ছাড়া পণ্য', esc_html( implode( ', ', array_slice( wp_list_pluck( $none, 'name' ), 0, 8 ) ) ) . '। এগুলোতে একটা category দিন, না দিলে দোকানের শেষে "অন্যান্য"-তে থাকে।' );
	}
	$row( get_option( 'permalink_structure' ) ? 'yes' : 'todo', 'পেজের ঠিকানা', get_option( 'permalink_structure' ) ? 'আগের লিংকগুলোই চলছে, থিম কোনো লিংক বদলায় না।' : $link( 'options-permalink.php', 'Settings > Permalinks' ) . ' থেকে "Post name" বেছে নিন।' );
	$missing = array_filter( wp_list_pluck( nr_made_pages(), 0 ), function ( $k ) {
		return ! nr_template_page( $k );
	}, ARRAY_FILTER_USE_KEY );
	$row( $missing ? 'todo' : 'yes', 'থিমের নিজের পেজ', $missing ? 'বাকি: ' . esc_html( implode( ', ', $missing ) ) . '। নিচের বোতামে তৈরি হয়ে মেনুতে চলে আসবে। আপনার আগের পেজে হাত পড়বে না।' : 'যাচাই ও ফেরত, আমাদের কথা, যোগাযোগ, অর্ডার ট্র্যাক আর অভিযোগ, সবই আছে।' );
	if ( nr_page( 'track' ) ) {
		$row( 'yes', 'অর্ডার ট্র্যাক', '<a href="' . esc_url( get_permalink( nr_page( 'track' ) ) ) . '">পেজটা দেখুন</a>। অর্ডার কুরিয়ারে দিলে ' . $link( 'admin.php?page=wc-orders', 'WooCommerce > Orders' ) . '-এ অর্ডারটা খুলে ডান পাশের "ট্র্যাকিং" বাক্সে ধাপ বদলে দিন, না বদলালে ক্রেতা "অর্ডার পেয়েছি"-ই দেখবেন। কয়েকটা একসাথে বদলাতে তালিকার Bulk actions।' );
	}
	if ( nr_page( 'complaint' ) ) {
		$row( 'yes', 'অভিযোগ', '<a href="' . esc_url( get_permalink( nr_page( 'complaint' ) ) ) . '">পেজটা দেখুন</a>। ক্রেতারা যা পাঠান তা বাঁ পাশের ' . $link( 'edit.php?post_type=nr_complaint', 'অভিযোগ' ) . ' মেনুতে জমা হয়, আর নতুন অর্ডারের ই-মেইলেও খবর যায়।' );
	}
	// দোকানে আগে থেকেই এমন পেজ থাকতে পারে। সেগুলোয় হাত দিই না, শুধু জানাই
	$old = [];
	foreach ( [ 'track' => [ 'track-order', 'order-tracking' ], 'complaint' => [ 'complaint' ] ] as $k => $slugs ) {
		foreach ( nr_page( $k ) ? $slugs : [] as $slug ) {
			$p = get_page_by_path( $slug );
			if ( $p && 'publish' === $p->post_status && $p->ID !== nr_page( $k ) ) {
				$old[] = '<a href="' . esc_url( get_edit_post_link( $p ) ) . '">' . esc_html( $p->post_title ) . '</a> (/' . esc_html( $slug ) . '/)';
			}
		}
	}
	if ( $old ) {
		$row( 'info', 'আগের ট্র্যাক আর অভিযোগের পেজ', implode( ', ', $old ) . ' এখনো আছে। মেনু আর ফুটারে নতুন পেজগুলোই দেখায়। আগেরগুলো আর না লাগলে Draft করে দিন, তখন সেগুলোর পুরোনো লিংক নিজে থেকেই নতুন পেজে যাবে।' );
	}
	foreach ( [ 'cart' => 'ব্যাগ', 'checkout' => 'চেকআউট' ] as $k => $name ) {
		$p = get_post( wc_get_page_id( $k ) );
		if ( ! $p || 'publish' !== $p->post_status ) {
			$row( 'todo', $name, 'পেজ ঠিক করা নেই: ' . $link( 'admin.php?page=wc-settings&tab=advanced', 'WooCommerce > Settings > Advanced' ) . '।' );
		} elseif ( has_block( "woocommerce/$k", $p ) ) {
			$row( 'info', $name, "এই পেজে WooCommerce-এর Block আছে। থিমের ডিজাইন পেতে Block-এর জায়গায় শুধু <code>[woocommerce_$k]</code> রাখুন।" );
		}
	}
	$home = nr_built_home();
	if ( $home || nr_can_build() ) {
		$press = function ( $do, $label, $class, $ask = '' ) {
			return '<form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '" style="display:inline-block;margin:8px 8px 0 0"' . ( $ask ? ' onsubmit="return confirm(' . esc_attr( wp_json_encode( $ask, JSON_UNESCAPED_UNICODE ) ) . ')"' : '' ) . '>' . wp_nonce_field( 'nooriyah', '_wpnonce', true, false ) . '<input type="hidden" name="action" value="nooriyah"><input type="hidden" name="do" value="' . esc_attr( $do ) . '"><button class="' . esc_attr( $class ) . '">' . esc_html( $label ) . '</button></form>';
		};
		echo '<tr><td style="width:110px"><b style="color:' . ( $home ? '#09784e">ঠিক আছে' : '#475569">জেনে রাখুন' ) . '</b></td><td><b>হোম Elementor-এ</b><br>';
		if ( $home ) {
			echo 'চালু। স্লাইড, পণ্যের সারি, ব্যানার আর রিভিউ Elementor-এই বদলান, Publish চাপলেই ক্রেতা দেখেন। ' . ( $home['plain'] ? 'পেজটা থিম নিজে আঁকে, তাই আগের মতোই হালকা।' : 'এতে Elementor-এর নিজের widget বা সাজও আছে, তাই Elementor-এর ফাইলও নামে।' )
				. '<br><a class="button button-primary" style="margin:8px 8px 0 0" href="' . esc_url( nr_edit_home_url() ) . '">Elementor-এ হোম খুলুন</a>' . $press( 'unhome', 'আগের অবস্থায় ফেরান', 'button', 'হোম আগের অবস্থায় ফিরে যাবে। এখনকার সাজটা Pages-এ খসড়া হয়ে থাকবে। ফেরাবেন?' );
		} else {
			echo 'এখন হোমের স্লাইড, ব্যানার আর রিভিউ Customize থেকে বদলায়। চাইলে পুরো হোমটা Elementor-এ আনা যায়: প্রতিটা অংশ আলাদা ব্লক, লেখা-ছবি বদলানো, আগে-পরে করা, বাদ দেওয়া যায়। দেখতে একই থাকবে। "Home" পেজে এখন যা আছে তা খসড়া পেজ হয়ে থেকে যাবে।<br>' . $press( 'home', 'হোম Elementor-এ আনুন', 'button button-primary' );
		}
		echo '</td></tr>';
	}
	$row( nr_one_page() ? 'yes' : 'info', 'ব্যাগ থেকেই অর্ডার', nr_one_page() ? 'চালু। ব্যাগের পেজেই নাম, মোবাইল আর ঠিকানা লিখে অর্ডার হয়, আলাদা চেকআউট পেজ লাগে না।' : 'বন্ধ, অর্ডারের জন্য আলাদা চেকআউট পেজ খোলে। চালু করতে Customize > NOORIYAH > দোকানের তথ্য।' );
	$row( nr_side_bag() ? 'yes' : 'info', 'পাশের ব্যাগ', nr_side_bag() ? 'চালু। ব্যাগে চাপলে' . ( nr_opt( 'side_open' ) ? ' বা কিছু রাখলে' : '' ) . ' পেজ না বদলে পাশ থেকে খোলে। "এগুলোও নিতে পারেন"-এ নিজের পছন্দের জিনিস দিতে পণ্যের Linked Products > Cross-sells ঘরে লিখুন।' : 'বন্ধ, ব্যাগে চাপলে ব্যাগের পেজে যায়। চালু করতে Customize > NOORIYAH > দোকান।' );
	$rates = 0;
	foreach ( array_merge( [ [ 'zone_id' => 0 ] ], WC_Shipping_Zones::get_zones() ) as $z ) {
		$rates += count( ( new WC_Shipping_Zone( $z['zone_id'] ) )->get_shipping_methods( true ) );
	}
	$row( $rates ? 'yes' : 'todo', 'ডেলিভারি চার্জ', $rates ? 'WooCommerce-এ যেমন আছে তেমনই। পেজের লেখাটা (' . esc_html( nr_charge_line() ) . ') বদলাতে Customize।' : 'কোনো চার্জ সেট করা নেই: ' . $link( 'admin.php?page=wc-settings&tab=shipping', 'WooCommerce > Settings > Shipping' ) . '।' );
	if ( $rates ) {
		$on   = (bool) nr_opt( 'free_on' );
		$town = nr_town();
		$num  = function ( $k, $hint = '' ) {
			return ' ৳ <input type="text" inputmode="numeric" name="free_' . $k . '" value="' . esc_attr( nr_opt( "free_$k" ) ) . '" style="width:80px" placeholder="' . esc_attr( $hint ) . '"> ';
		};
		$line = function ( $html ) {
			return '<label style="display:block;margin:8px 0">' . $html . '</label>';
		};
		$free = $town['ids'] && ! $town['cost'];
		echo '<tr><td><b style="color:' . ( $on ? '#09784e">ঠিক আছে' : '#475569">জেনে রাখুন' ) . '</b></td><td><b>এত টাকা কিনলে ডেলিভারি ফ্রি</b><br>' . ( $on ? 'চালু। ' : 'বন্ধ। চালু করলে ' ) . 'ক্রেতা পণ্যের পেজে, পাশের ব্যাগে আর অর্ডারের পেজে দেখেন আর কত টাকা কিনলে ফ্রি। সীমা পার হলে অর্ডারের আসল চার্জও শূন্য হয়।'
			. '<form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '">' . wp_nonce_field( 'nooriyah', '_wpnonce', true, false ) . '<input type="hidden" name="action" value="nooriyah">';
		if ( $town['ids'] ) {
			echo $line( 'যশোর শহরে' . $num( 'in' ) . 'বা বেশি কিনলে ফ্রি, তার কম কিনলে চার্জ' . $num( 'fee', $free ? 'যেমন ৫০' : '' ) ) // phpcs:ignore
				. '<small>' . ( $free ? 'এখন WooCommerce-এ যশোর শহরে সবসময়ই ফ্রি। চার্জের ঘর খালি রাখলে তা-ই থাকবে, যশোরের সীমাটা দেখাবে না।' : 'চার্জের ঘর খালি রাখলে WooCommerce-এ যা আছে তা-ই।' ) . ' যশোর শহর ধরা হচ্ছে: ' . esc_html( implode( ', ', $town['names'] ) ) . '</small>';
		} else {
			echo '<p>ডেলিভারির তালিকায় যশোর শহরের আলাদা নাম পেলাম না, তাই শুধু সারা দেশেরটা কাজ করবে।</p>';
		}
		echo $line( 'সারা দেশে' . $num( 'out' ) . 'বা বেশি কিনলে ফ্রি' ) // phpcs:ignore
			. '<button class="button button-primary" name="do" value="free">' . ( $on ? 'সেভ করুন' : 'চালু করুন' ) . '</button>' . ( $on ? ' <button class="button" name="do" value="unfree">বন্ধ করুন</button>' : '' ) . '</form></td></tr>';
	}

	nr_points_row();

	$bk  = WC()->payment_gateways()->payment_gateways()['nooriyah_bkash'] ?? null;
	$set = $link( 'admin.php?page=wc-settings&tab=checkout&section=nooriyah_bkash', 'bKash-এর সেটিং' );
	if ( $bk ) {
		$row( ! $bk->number ? 'todo' : ( 'yes' === $bk->enabled ? 'yes' : 'info' ), 'bKash পেমেন্ট', ! $bk->number ? "আপনার bKash নম্বর দেওয়া নেই, তাই চেকআউটে দেখাচ্ছে না। $set খুলে নম্বর লিখুন।" : ( 'yes' === $bk->enabled ? 'চালু। ক্রেতা ' . esc_html( $bk->number ) . ' নম্বরে ' . esc_html( $bk->kind ) . " করবেন। নম্বরটা ঠিক আছে তো? $set" : "বন্ধ আছে। $set" ) );
	}
	$pre = array_filter( nr_items(), function ( $i ) {
		return array_filter( array_column( $i['sizes'], 'pre' ), 'is_string' );
	} );
	if ( $pre ) {
		$row( 'info', 'প্রি-অর্ডার চলছে', esc_html( implode( ', ', wp_list_pluck( $pre, 'name' ) ) ) );
	}

	$h = nr_check_home();
	if ( nr_page_cache() && ! isset( $h['error'] ) && ! $h['ready'] ) {
		$first = $h['time'];
		$h     = nr_check_home(); // প্রথমবারে বানিয়ে জমা রাখে, দ্বিতীয়বারে জমানোটাই আসার কথা
	}
	if ( ! empty( $h['ready'] ) ) {
		$row( 'yes', 'তাড়াতাড়ি পেজ', 'চালু। ' . nr_bn( count( glob( nr_cache_dir() . '/*.html' ) ?: [] ) ) . 'টা পেজ তৈরি করে রাখা আছে। হোম দিতে সার্ভারের লাগল ' . nr_bn( round( $h['time'], 2 ) ) . ' সেকেন্ড' . ( isset( $first ) ? ', তৈরি না থাকলে লাগত ' . nr_bn( round( $first, 2 ) ) . ' সেকেন্ড' : '' ) . '। দাম বা স্টক বদলালে নিজে থেকেই নতুন হয়।' );
	} elseif ( nr_page_cache() && ! isset( $h['error'] ) ) {
		$row( 'todo', 'তাড়াতাড়ি পেজ', time() - (int) get_option( 'nooriyah_cache_note' ) < DAY_IN_SECONDS ? 'PixelYourSite-এর Facebook সেটিং-এ "Use Ajax when API is enabled" চালু করুন। বন্ধ থাকলে জমানো পেজে বিজ্ঞাপনের হিসাব ভুল হতো, তাই থিম পেজ জমা রাখছে না।' : 'পেজ জমা রাখা যাচ্ছে না। <code>' . esc_html( nr_cache_dir() ) . '</code> ফোল্ডারে লেখার অনুমতি আছে কি না হোস্টিং থেকে দেখুন।' );
	} elseif ( isset( $h['error'] ) ) {
		$row( 'info', 'পেজ cache', 'সার্ভার নিজের হোম খুলতে পারেনি, তাই দেখা গেল না: ' . esc_html( $h['error'] ) );
	} else {
		$session = in_array( 'PHPSESSID', $h['cookies'], true );
		$blocked = $session || preg_match( '/no-store|no-cache|private/', $h['cache'] );
		$time    = 'হোম বানাতে সার্ভারের লাগল ' . nr_bn( round( $h['time'], 1 ) ) . ' সেকেন্ড। ';
		if ( ! $blocked ) {
			$row( 'yes', 'পেজ cache', $time . 'cache আটকানোর মতো কিছু পেলাম না। cache প্লাগইন চালু থাকলে পেজ প্রায় সাথে সাথে খুলবে।' );
		} else {
			$more = '';
			if ( $session && isset( $_GET['who'] ) && check_admin_referer( 'nr_who', 'who' ) ) {
				list( $who, $all ) = nr_who_starts_session();
				$more = '<br><b>যেসব প্লাগইনের কোডে session আছে:</b> ' . ( $who ? esc_html( implode( ', ', array_keys( $who ) ) ) . '। staging-এ একটা একটা করে বন্ধ করে এই পেজ আবার খুলুন। যেটা বন্ধ করলে এই সতর্কতা চলে যায় সেটাই কারণ।' : 'পেলাম না।' ) . ( $all ? '' : ' (সময় শেষ, সব দেখা হয়নি)' );
			} elseif ( $session ) {
				$more = '<br><a class="button" href="' . esc_url( wp_nonce_url( admin_url( 'themes.php?page=nooriyah' ), 'nr_who', 'who' ) ) . '">কোন প্লাগইন, খুঁজে দেখুন</a>';
			}
			$row( 'todo', 'পেজ cache আটকে আছে', $time . ( $session ? 'কোনো একটা প্লাগইন প্রত্যেক ক্রেতার জন্য আলাদা session খুলছে, তাই cache কাজ করে না আর প্রতি পেজে দেরি হয়।' : 'সার্ভার বলছে পেজ জমা রাখা যাবে না (<code>' . esc_html( $h['cache'] ) . '</code>)।' ) . $more );
		}
	}

	$old = [];
	if ( nr_side_bag() && is_plugin_active( 'modern-cart/modern-cart.php' ) ) {
		$old[] = 'Modern Cart: পাশ থেকে খোলা ব্যাগ থিমেই আছে, তাই এখন ওটা দেখায় না';
	}
	// হোম Elementor-এ থাকলে সেটা বদলাতে Elementor লাগে
	foreach ( array_diff_key( [ 'woodmart-core/woodmart-core.php' => 'WoodMart Core: WoodMart থিম ছাড়া কাজে লাগে না', 'woo-variation-swatches/woo-variation-swatches.php' => 'Variation Swatches: সাইজের বোতাম থিমেই আছে', 'elementor-pro/elementor-pro.php' => 'Elementor Pro: Elementor-এ বানানো কোনো পেজ না থাকলে', 'elementor/elementor.php' => 'Elementor: Elementor-এ বানানো কোনো পেজ না থাকলে' ], $home ? [ 'elementor/elementor.php' => 1 ] : [] ) as $file => $why ) {
		if ( is_plugin_active( $file ) ) {
			$old[] = esc_html( $why );
		}
	}
	if ( preg_grep( '~^yith-(?:woocommerce-)?pre-order~', (array) get_option( 'active_plugins' ) ) ) {
		$old[] = 'YITH Pre-Order: প্রি-অর্ডার থিমেই আছে, দুটো একসাথে চালাবেন না';
	}
	if ( $old ) {
		$pages = get_posts( [ 'post_type' => 'page', 'post_status' => 'publish', 'numberposts' => 30, 'meta_key' => '_elementor_edit_mode', 'meta_value' => 'builder' ] );
		$row( 'info', 'যেগুলো আর না-ও লাগতে পারে', implode( '<br>', $old ) . '<br>আগে staging-এ বন্ধ করে দেখুন।' . ( $pages ? ' এখন Elementor-এ বানানো পেজ: ' . esc_html( implode( ', ', wp_list_pluck( $pages, 'post_title' ) ) ) . '।' : '' ) );
	}
	$theme_parts = array_intersect( array_keys( (array) get_option( 'elementor_pro_theme_builder_conditions', [] ) ), [ 'header', 'footer', 'single', 'single-product', 'archive', 'product-archive' ] );
	if ( $theme_parts && is_plugin_active( 'elementor-pro/elementor-pro.php' ) ) {
		$row( 'info', 'Elementor Theme Builder', 'Elementor-এ বানানো ' . esc_html( implode( ', ', $theme_parts ) ) . ' এই থিমেরটার জায়গা নিতে পারে। Templates > Theme Builder থেকে সেগুলো বন্ধ করুন।' );
	}
	echo '</tbody></table>';
	if ( $missing ) {
		$form( 'pages', 'বাকি পেজ তৈরি করুন', 'button button-primary' );
	}
	echo '<a class="button" style="margin:0 8px 8px 0" href="' . esc_url( admin_url( 'customize.php?autofocus[panel]=nr' ) ) . '">' . ( $home ? 'ফোন, ঠিকানা বদলান' : 'ফোন, স্লাইড, রিভিউ বদলান' ) . '</a>';
	$form( 'fresh', 'দোকানের তালিকা নতুন করুন' );
	nr_setup_english( $form );
	echo '<h2>কোনটা কোথায় বদলাবেন</h2><table class="widefat striped" style="max-width:900px"><tbody>';
	foreach ( [
		'দাম, স্টক, ছবি, নাম' => 'Products > পণ্য খুলুন। সেভ করলেই দোকানে বদলে যায়।',
		'"কোথা থেকে", "স্বাদ", ল্যাবের চিহ্ন' => 'Products > পণ্য > Product data-তে "NOORIYAH" ট্যাব।',
		'হোমের স্লাইড, ব্যানার, রিভিউ' => $home ? 'Elementor-এ "Home" পেজ। উপরের "Elementor-এ হোম খুলুন" চাপুন।' : 'Appearance > Customize > NOORIYAH।',
		'পণ্যের English নাম আর লেখা' => 'Products > পণ্য > Product data-তে "NOORIYAH" ট্যাব।',
		'বাকি English লেখা' => 'এই পেজের "English ভার্সন" অংশে।',
		'প্রি-অর্ডার' => 'Products > পণ্য > Product data-তে "NOORIYAH" ট্যাব: টিক দিন আর তারিখ বসান।',
		'রিভিউর নাম আর ছবি' => $home ? 'Elementor-এ "Home" পেজ > "ক্রেতার রিভিউ" অংশে চাপুন > একটা রিভিউ খুলুন: নাম, ছবি, লেখা সব সেখানে। Add Item চাপলে নতুন রিভিউ।' : 'Appearance > Customize > NOORIYAH > হোমের রিভিউ।',
		'অর্ডার কোন ধাপে' => 'WooCommerce > Orders > অর্ডার খুলুন > ডান পাশের "ট্র্যাকিং"।',
		'অভিযোগ' => 'বাঁ পাশের "অভিযোগ" মেনু। উত্তর লিখলে ক্রেতা তার লিংকে দেখেন।',
		'bKash নম্বর' => 'WooCommerce > Settings > Payments > bKash।',
		'"বেশি বিক্রি হচ্ছে"' => 'নিজে থেকেই: যেগুলো সত্যিই বেশি বিক্রি হয়েছে।',
		'ডেলিভারি চার্জ' => 'WooCommerce > Settings > Shipping। পেজের লেখাটা Customize-এ।',
	] as $what => $where ) {
		echo '<tr><td style="width:260px"><b>' . esc_html( $what ) . '</b></td><td>' . esc_html( $where ) . '</td></tr>';
	}
	echo '</tbody></table></div>';
}
