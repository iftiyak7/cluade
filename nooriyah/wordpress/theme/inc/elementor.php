<?php
/**
 * Elementor-এ "NOORIYAH" ব্লক, আর হোমটাকে Elementor-এ বদলানোর মতো করা।
 * কী কী বদলানো যায় আর কেমন দেখায় সেটা inc/home.php-তে, এখানে শুধু Elementor-এর সাথে জোড়া।
 */
defined( 'ABSPATH' ) || exit;

add_action( 'elementor/elements/categories_registered', function ( $m ) {
	$m->add_category( 'nooriyah', [ 'title' => 'NOORIYAH', 'icon' => 'eicon-products' ] );
} );
add_action( 'elementor/widgets/register', function ( $m ) {
	require_once NR_DIR . '/inc/blocks.php';
	foreach ( [ 'Slider', 'Facts', 'Cats', 'Products', 'Promos', 'Assure', 'Reviews' ] as $c ) {
		$c = "NR_Block_$c";
		$m->register( new $c() );
	}
} );

/** নতুন ব্লক বসালে শুরুতে যা থাকে: হোমের একই অংশের মতো। */
function nr_block_start( $type ) {
	static $all = null;
	if ( null === $all ) {
		$all = [];
		foreach ( nr_home_start() as $x ) {
			$all += [ $x[0] => nr_block_stamp( ...$x ) ];
		}
	}
	return $all[ $type ] ?? nr_block_stamp( $type, [] );
}

/** থিমের মান থেকে Elementor-এর সেটিং: ছবি আর লিংক তার নিজের চেহারায়, সারিগুলোতে নম্বর। */
function nr_block_stamp( $type, $set ) {
	return nr_stamp( nr_blocks()[ $type ]['fields'], $set );
}
function nr_stamp( $fields, $set ) {
	$out = [];
	foreach ( $fields as $k => $f ) {
		$v = $set[ $k ] ?? '';
		if ( 'rows' === $f[0] ) {
			$out[ $k ] = array_map( function ( $r ) use ( $f ) {
				return nr_stamp( $f[3], $r ) + [ '_id' => substr( md5( wp_json_encode( $r ) . wp_rand() ), 0, 7 ) ];
			}, array_values( is_array( $v ) ? $v : [] ) );
		} elseif ( 'url' === $f[0] ) {
			$out[ $k ] = [ 'url' => (string) $v, 'is_external' => '', 'nofollow' => '', 'custom_attributes' => '' ];
		} elseif ( 'image' === $f[0] ) {
			$id        = absint( $v );
			$out[ $k ] = [ 'id' => $id ?: '', 'url' => $id ? (string) wp_get_attachment_image_url( $id, 'full' ) : nr_made_photo( $k, $set['made'] ?? '' ) ];
		} elseif ( 'cats' === $f[0] ) {
			$out[ $k ] = array_values( is_array( $v ) ? $v : [] );
		} elseif ( 'number' === $f[0] ) {
			$out[ $k ] = absint( $v );
		} else {
			$out[ $k ] = (string) $v;
		}
	}
	return $out;
}
/** থিমের সাথে আসা ছবির ঠিকানা, যাতে editor-এর ঘরে এখনকার ছবিটা দেখা যায়। */
function nr_made_photo( $k, $made ) {
	if ( ! $made ) {
		return '';
	}
	$file = [ 'wide' => "slide-$made-1280", 'phone' => "slide-$made-p", 'image' => $made ][ $k ] ?? '';
	return $file ? NR_URI . "/assets/img/$file.webp" : '';
}

/**
 * Elementor সেভ করার সময় শুরুর মানের সাথে মিলে গেলে সেটা লেখে না। তখন থিমের পরের ভার্সনে শুরুর লেখা বদলালে
 * দোকানদারের হোমও বদলে যেত। তাই আমাদের ব্লকের সব মান সবসময় লিখে রাখা।
 */
add_filter( 'elementor/document/save/data', function ( $data, $doc = null ) {
	if ( $doc && wp_doing_ajax() && nr_old_home_tab( $doc->get_main_id(), $data['elements'] ?? [] ) ) {
		throw new \Exception( 'এই ট্যাবে পুরোনো হোম খোলা আছে, তাই সেভ করিনি। পেজটা একবার reload করুন, নতুন হোম খুলবে।' );
	}
	$walk = function ( $els ) use ( &$walk ) {
		foreach ( $els as &$e ) {
			$type = preg_replace( '/^nr-/', '', $e['widgetType'] ?? '', 1, $ours );
			if ( $ours && isset( nr_blocks()[ $type ] ) ) {
				$e['settings'] = (array) ( $e['settings'] ?? [] ) + nr_block_start( $type );
			}
			if ( ! empty( $e['elements'] ) ) {
				$e['elements'] = $walk( $e['elements'] );
			}
		}
		return $els;
	};
	if ( ! empty( $data['elements'] ) && is_array( $data['elements'] ) ) {
		$data['elements'] = $walk( $data['elements'] );
	}
	return $data;
}, 10, 2 );

/** নতুন হোম আনার আগে থেকে খোলা কোনো ট্যাব সেভ করতে চাইছে কি না। করতে দিলে নতুন হোমের জায়গায় পুরোনোটা বসে যেত। */
function nr_old_home_tab( $id, $els ) {
	$old = get_post_meta( $id, '_nooriyah_home', true ) ? (int) get_post_meta( $id, '_nooriyah_old_home', true ) : 0;
	if ( ! $old || ! $els || ! is_array( $els ) || false !== strpos( (string) wp_json_encode( $els ), '"widgetType":"nr-' ) ) {
		return false;
	}
	$was = json_decode( (string) get_post_meta( $old, '_elementor_data', true ), true );
	return (bool) array_intersect( array_column( $els, 'id' ), array_column( is_array( $was ) ? $was : [], 'id' ) );
}

/** এই পেজে আমাদের ব্লক আছে কি না। */
function nr_has_blocks() {
	$id = is_singular() ? get_queried_object_id() : 0;
	return $id && false !== strpos( (string) get_post_meta( $id, '_elementor_data', true ), '"widgetType":"nr-' );
}
// Elementor-এর CSS সব ছবির মাপ নিজের মতো করে দেয়। আমাদেরটা তার পরে থাকলে ব্লকের ছবি ঠিক মাপেই থাকে।
add_action( 'wp_enqueue_scripts', function () {
	$all = wp_styles()->registered;
	if ( isset( $all['nooriyah'], $all['elementor-frontend'] ) && ( nr_in_builder() || nr_has_blocks() ) && ( ! nr_own_home() || nr_home_by_builder() ) ) {
		$all['nooriyah']->deps[] = 'elementor-frontend';
	}
}, 9999 );

/* ── হোমটা Elementor-এ আনা, আর দরকারে ফেরানো ── */

function nr_can_build() {
	return class_exists( '\Elementor\Plugin' ) && ! empty( \Elementor\Plugin::$instance->documents ) && \Elementor\Plugin::$instance->experiments->is_feature_active( 'container' );
}

/** এখনকার হোমের সব অংশ, Elementor-এর ভাষায়: প্রতি অংশ একটা বাক্সে, যাতে টেনে সরানো যায়। */
function nr_home_elements() {
	$out = [];
	$id  = function () {
		return substr( md5( uniqid( '', true ) . wp_rand() ), 0, 7 );
	};
	foreach ( nr_home_start() as $x ) {
		$name  = 'products' === $x[0] ? $x[1]['heading'] : nr_blocks()[ $x[0] ]['title'];
		$out[] = [
			'id' => $id(), 'elType' => 'container', 'isInner' => false, 'settings' => nr_home_box() + [ '_title' => $name ],
			'elements' => [ [ 'id' => $id(), 'elType' => 'widget', 'widgetType' => "nr-$x[0]", 'isInner' => false, 'settings' => nr_block_stamp( $x[0], $x[1] ) + [ '_title' => $name ], 'elements' => [] ] ],
		];
	}
	return $out;
}

/** পেজের Elementor-এর তথ্য হুবহু আরেক পেজে। সোজা database-এ কপি, যাতে একটা অক্ষরও না বদলায়। */
function nr_copy_built( $from, $to, $all ) {
	global $wpdb;
	$skip = [ '_edit_lock', '_edit_last', '_wp_old_slug', '_wp_old_date', '_elementor_css', '_elementor_element_cache', '_elementor_page_assets', '_nooriyah_home', '_nooriyah_old_home' ];
	$rows = $wpdb->get_results( $wpdb->prepare( "SELECT meta_key, meta_value FROM {$wpdb->postmeta} WHERE post_id = %d ORDER BY meta_id", $from ), ARRAY_A ); // phpcs:ignore
	$pick = array_filter( $rows, function ( $r ) use ( $skip, $all ) {
		return ! in_array( $r['meta_key'], $skip, true ) && ( $all || 0 === strpos( $r['meta_key'], '_elementor' ) || '_wp_page_template' === $r['meta_key'] );
	} );
	foreach ( get_post_custom_keys( $to ) ?: [] as $k ) {
		if ( 0 === strpos( $k, '_elementor' ) || '_wp_page_template' === $k ) {
			delete_post_meta( $to, $k );
		}
	}
	foreach ( $pick as $r ) {
		$wpdb->insert( $wpdb->postmeta, [ 'post_id' => $to, 'meta_key' => $r['meta_key'], 'meta_value' => $r['meta_value'] ] ); // phpcs:ignore
	}
	clean_post_cache( $to );
	wp_cache_delete( $to, 'post_meta' );
	return get_post_meta( $to, '_elementor_data', true ) === get_post_meta( $from, '_elementor_data', true );
}
/** পেজের একটা খসড়া কপি। ঠিকমতো না হলে 0, তখন আসল পেজে হাত দেওয়া হয় না। */
function nr_backup_page( $id, $title ) {
	$p    = get_post( $id );
	$copy = wp_insert_post( wp_slash( [ 'post_type' => 'page', 'post_status' => 'draft', 'post_title' => $title . ', ' . wp_date( 'j M Y, H:i' ), 'post_content' => $p->post_content, 'post_excerpt' => $p->post_excerpt ] ) );
	if ( ! $copy || is_wp_error( $copy ) || ! nr_copy_built( $id, $copy, true ) || get_post( $copy )->post_content !== $p->post_content ) {
		return 0;
	}
	return $copy;
}
function nr_forget_builder_files( $id ) {
	delete_post_meta( $id, '_elementor_element_cache' );
	if ( class_exists( '\Elementor\Core\Files\CSS\Post' ) ) {
		\Elementor\Core\Files\CSS\Post::create( $id )->delete();
	}
}

/** নতুন হোমটা "Home" পেজে Elementor-এর ব্লক হিসেবে বসানো। আগের হোম খসড়া পেজ হয়ে থেকে যায়। ভুল হলে কী ভুল সেটা ফেরত দেয়। */
function nr_home_make() {
	if ( ! nr_can_build() ) {
		return 'Elementor চালু নেই, বা তার Container বন্ধ করা আছে।';
	}
	$id = 'page' === get_option( 'show_on_front' ) ? (int) get_option( 'page_on_front' ) : 0;
	if ( $id && 'publish' !== get_post_status( $id ) ) {
		$id = 0;
	}
	if ( $id && ! current_user_can( 'edit_post', $id ) ) {
		return 'এই পেজ বদলানোর অনুমতি নেই।';
	}
	$new = ! $id;
	$old = 0;
	if ( $new ) {
		$id = wp_insert_post( [ 'post_type' => 'page', 'post_status' => 'publish', 'post_title' => 'হোম', 'post_name' => 'home' ] );
		if ( ! $id || is_wp_error( $id ) ) {
			return 'পেজ তৈরি করা গেল না।';
		}
	} else {
		$old = nr_backup_page( $id, 'পুরোনো হোম (ব্যাকআপ)' );
		if ( ! $old ) {
			return 'আগের হোমের ব্যাকআপ নেওয়া গেল না, তাই কিছু বদলাইনি।';
		}
	}
	$els = nr_home_elements();
	// আগের হোমের পেছনের রং, চওড়া, template এসব নতুন হোমে লাগে না, ব্যাকআপে আছে
	delete_post_meta( $id, '_elementor_page_settings' );
	delete_post_meta( $id, '_wp_page_template' );
	$doc = \Elementor\Plugin::$instance->documents->get( $id, false );
	$ok  = false;
	if ( $doc ) {
		$doc->set_is_built_with_elementor( true );
		$ok = $doc->save( [ 'elements' => $els, 'settings' => [ 'post_status' => 'publish' ] ] );
	}
	wp_cache_delete( $id, 'post_meta' );
	$saved = [];
	nr_home_walk( json_decode( (string) get_post_meta( $id, '_elementor_data', true ), true ), $saved );
	if ( ! $ok || count( $saved ) !== count( $els ) ) {
		if ( $old ) {
			nr_copy_built( $old, $id, false );
			wp_update_post( wp_slash( [ 'ID' => $id, 'post_content' => get_post( $old )->post_content ] ) );
			nr_forget_builder_files( $id );
		}
		return 'Elementor পেজটা সেভ করতে পারল না, তাই আগেরটাই রেখে দিয়েছি।';
	}
	update_post_meta( $id, '_nooriyah_home', 1 );
	$old ? update_post_meta( $id, '_nooriyah_old_home', $old ) : delete_post_meta( $id, '_nooriyah_old_home' );
	if ( $new ) {
		update_option( 'show_on_front', 'page' );
		update_option( 'page_on_front', $id );
	}
	nr_forget_builder_files( $id );
	return '';
}

/** আগের অবস্থায় ফেরা: "Home" পেজে আগের লেখা, ক্রেতা দেখেন থিমের নিজের হোম। এখনকার সাজটাও খসড়া হয়ে থাকে। */
function nr_home_undo() {
	$b = nr_built_home();
	if ( ! $b || ! current_user_can( 'edit_post', $b['id'] ) ) {
		return 'ফেরানোর মতো কিছু নেই।';
	}
	$id  = $b['id'];
	$old = (int) get_post_meta( $id, '_nooriyah_old_home', true );
	if ( $old && get_post( $old ) ) {
		if ( ! nr_backup_page( $id, 'NOORIYAH হোম (ব্যাকআপ)' ) || ! nr_copy_built( $old, $id, false ) ) {
			return 'ব্যাকআপ নেওয়া গেল না, তাই কিছু বদলাইনি।';
		}
		wp_update_post( wp_slash( [ 'ID' => $id, 'post_content' => get_post( $old )->post_content ] ) );
	}
	delete_post_meta( $id, '_nooriyah_home' );
	nr_forget_builder_files( $id );
	return '';
}

/** "Home" পেজটা কি এখনো পুরোনো হোম, অথচ ক্রেতা দেখেন থিমের নতুন হোম? যিনি সেটা বদলাতে পারেন শুধু তাঁর জন্য হ্যাঁ। */
function nr_home_waits( $id ) {
	return $id && 'page' === get_option( 'show_on_front' ) && (int) get_option( 'page_on_front' ) === (int) $id && ! nr_opt( 'page_home' ) && ! nr_built_home() && nr_can_build()
		&& current_user_can( 'edit_theme_options' ) && current_user_can( 'publish_pages' ) && current_user_can( 'edit_post', $id );
}
// এমন অবস্থায় Elementor-এ "Home" খুললে আগে জিজ্ঞেস করা কোনটা চাই। সোজা পুরোনোটা খুললে মনে হয় সাইটটাই বদলায়নি।
add_action( 'admin_action_elementor', function () {
	$id = absint( $_GET['post'] ?? 0 ); // phpcs:ignore
	if ( isset( $_GET['nr_old'] ) || ! nr_home_waits( $id ) ) { // phpcs:ignore
		return;
	}
	$go = 'display:inline-block;margin:8px 0;padding:14px 26px;border:0;border-radius:10px;background:#09784e;color:#fff;font-family:inherit;font-size:18px;font-weight:600;line-height:1.3;cursor:pointer';
	wp_die(
		'<h1>কোন হোমটা খুলবেন?</h1>'
		. '<p>ক্রেতারা এখন যে নতুন হোম দেখেন, সেটা এখনো Elementor-এ আনা হয়নি। নিচের বোতামে একবার চাপলেই চলে আসবে। এরপর থেকে "Home" খুললে সোজা নতুনটাই খুলবে।</p>'
		. '<form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '">' . wp_nonce_field( 'nooriyah', '_wpnonce', true, false )
		. '<input type="hidden" name="action" value="nooriyah"><input type="hidden" name="open" value="1"><button name="do" value="home" style="' . esc_attr( $go ) . '">নতুন হোম খুলুন</button></form>'
		. '<p>পুরোনো হোম মুছবে না, Pages-এ "পুরোনো হোম (ব্যাকআপ)" নামে খসড়া হয়ে থাকবে।</p>'
		. '<p><a href="' . esc_url( admin_url( "post.php?post=$id&action=elementor&nr_old=1" ) ) . '">পুরোনো হোমটাই খুলুন</a> (এটা বদলালে দোকানে দেখাবে না)</p>',
		'হোম খুলছেন',
		[ 'response' => 200 ]
	);
}, 5 );

function nr_edit_home_url() {
	$b = nr_built_home();
	return $b ? admin_url( "post.php?post={$b['id']}&action=elementor" ) : '';
}
// হোম দেখার সময় উপরের কালো বারে সোজা Elementor-এ যাওয়ার লিংক (পেজটা থিম আঁকে বলে Elementor নিজেরটা দেয় না)
add_action( 'admin_bar_menu', function ( $bar ) {
	if ( ! is_admin() && nr_own_home() && nr_built_home() && nr_can_build() && current_user_can( 'edit_post', nr_built_home()['id'] ) && ! nr_home_by_builder() ) {
		$bar->add_node( [ 'id' => 'nr-home', 'title' => 'Edit Home with Elementor', 'href' => nr_edit_home_url() ] );
	}
}, 90 );
