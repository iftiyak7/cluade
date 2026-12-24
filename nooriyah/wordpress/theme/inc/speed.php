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

/** পুরোনো হোম পেজ Elementor-এ বানানো থাকলেও নতুন হোমে তার ফাইল লাগে না। পপ-আপ থাকলে হাত দিই না। */
function nr_drop_builder() {
	if ( ! is_front_page() || isset( $_GET['elementor-preview'] ) || nr_has_popup() ) {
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
