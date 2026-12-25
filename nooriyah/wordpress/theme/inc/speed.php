<?php
/** যা এই থিমে লাগে না তা পেজ থেকে বাদ, যাতে ফোনে তাড়াতাড়ি খোলে। */
defined( 'ABSPATH' ) || exit;

add_action( 'init', function () {
	remove_action( 'wp_head', 'print_emoji_detection_script', 7 );
	remove_action( 'wp_print_styles', 'print_emoji_styles' );
	remove_action( 'wp_enqueue_scripts', 'wp_enqueue_emoji_styles' );
	remove_action( 'wp_head', 'wp_generator' );
	remove_action( 'wp_head', 'rsd_link' );
	remove_action( 'wp_head', 'wlwmanifest_link' );
	remove_action( 'wp_head', 'wp_shortlink_wp_head' );
	add_filter( 'emoji_svg_url', '__return_false' );
} );

/** এই পেজে WooCommerce-এর নিজের স্ক্রিপ্ট লাগে কি না। */
function nr_needs_woo_js() {
	return function_exists( 'is_cart' ) && ( is_cart() || is_checkout() || is_account_page() );
}
/** এই পেজের লেখা admin থেকে আসে কি না (ব্লক বা page builder দিয়ে বানানো হতে পারে)। */
function nr_has_content() {
	return is_singular() && ! is_front_page() && ! is_singular( 'product' ) && ! nr_needs_woo_js();
}

add_action( 'wp_enqueue_scripts', function () {
	if ( ! nr_has_content() ) {
		foreach ( [ 'wp-block-library', 'wp-block-library-theme', 'global-styles', 'classic-theme-styles', 'wc-blocks-style' ] as $h ) {
			wp_dequeue_style( $h );
		}
	}
	// কার্ডের বোতাম থিমের নিজের ছোট স্ক্রিপ্টে চলে। কোনো প্লাগইন এগুলোর উপর নির্ভর করলে WordPress নিজেই আবার আনে।
	if ( ! nr_needs_woo_js() ) {
		foreach ( [ 'woocommerce', 'wc-add-to-cart', 'wc-cart-fragments', 'wc-single-product' ] as $h ) {
			wp_dequeue_script( $h );
		}
	}
}, 99 );
// WooCommerce এটা wp_head-এ দেয় ব্লকের নোটিশের জন্য, থিমের নোটিশ আলাদা। পরে কোনো ব্লক চাইলে নিজেই আবার আনে।
add_action( 'wp_head', function () {
	wp_dequeue_style( 'wc-blocks-style' );
}, 11 );

/** হোম থিম নিজে আঁকলে Elementor-এর ফাইল লাগে না। Elementor দিয়েই আঁকতে হলে বা পপ-আপ থাকলে হাত দিই না। */
function nr_drop_builder() {
	if ( ! nr_own_home() || nr_has_popup() || ( function_exists( 'nr_home_by_builder' ) && nr_home_by_builder() ) ) {
		return;
	}
	foreach ( [ wp_styles(), wp_scripts() ] as $all ) {
		foreach ( $all->queue as $h ) {
			$from = isset( $all->registered[ $h ] ) ? (string) $all->registered[ $h ]->src : '';
			if ( preg_match( '#/(plugins|uploads)/elementor#', $from ) || preg_match( '#^elementor#', $h ) ) {
				$all->dequeue( $h );
			}
		}
	}
}
add_action( 'wp_print_styles', 'nr_drop_builder', 1 );
add_action( 'wp_print_footer_scripts', 'nr_drop_builder', 1 );

function nr_has_popup() {
	static $has = null;
	if ( null === $has ) {
		$has = post_type_exists( 'elementor_library' ) && get_posts( [ 'post_type' => 'elementor_library', 'numberposts' => 1, 'fields' => 'ids', 'meta_key' => '_elementor_template_type', 'meta_value' => 'popup' ] );
	}
	return (bool) $has;
}

/**
 * প্লাগইনের স্ক্রিপ্টগুলো পেজের উপরে থাকলে ফোনে সব নামা পর্যন্ত পর্দা সাদা থাকে, তাই এগুলো পেজের শেষে।
 * Pixel এমনিতেই পেজ তৈরি হওয়ার পরে চলে, তাই হিসাব একই থাকে। ব্যাগ, চেকআউট আর অ্যাকাউন্টে হাত দিই না।
 */
add_action( 'wp_head', function () {
	if ( ! nr_opt( 'late_js' ) || nr_needs_woo_js() || nr_in_builder() || is_customize_preview() ) {
		return;
	}
	// সাইজের বোতাম থিমেই আছে, শুধু কয়েক গুণের পণ্যের পেজে প্লাগইনটার কাজ থাকতে পারে
	if ( ! function_exists( 'is_product' ) || ! is_product() ) {
		wp_dequeue_script( 'woo-variation-swatches' );
		wp_dequeue_style( 'woo-variation-swatches' );
	}
	$all  = wp_scripts();
	$next = $all->queue;
	$seen = [ 'nooriyah' => 1 ];
	while ( $next ) {
		$h = array_pop( $next );
		if ( isset( $seen[ $h ] ) || ! isset( $all->registered[ $h ] ) ) {
			continue;
		}
		$seen[ $h ] = 1;
		$next       = array_merge( $next, $all->registered[ $h ]->deps );
		$all->add_data( $h, 'group', 1 );
	}
}, 7 );

/** লিংকে আঙুল বা মাউস গেলেই পরের পেজ আগেভাগে আনা (Chrome, Android)। ব্যাগ আর চেকআউট বাদ। */
add_filter( 'wp_speculation_rules_configuration', function ( $c ) {
	return is_array( $c ) ? [ 'mode' => 'prefetch', 'eagerness' => 'moderate' ] : $c;
} );
add_filter( 'wp_speculation_rules_href_exclude_paths', function ( $paths ) {
	foreach ( [ 'cart', 'checkout', 'myaccount' ] as $k ) {
		$id = function_exists( 'wc_get_page_id' ) ? wc_get_page_id( $k ) : 0;
		if ( $id > 0 ) {
			$paths[] = '/' . trim( (string) wp_parse_url( get_permalink( $id ), PHP_URL_PATH ), '/' ) . '/*';
		}
	}
	return $paths;
} );
