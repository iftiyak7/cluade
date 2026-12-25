<?php
defined( 'ABSPATH' ) || exit;

add_action( 'after_setup_theme', function () {
	add_theme_support( 'title-tag' );
	add_theme_support( 'post-thumbnails' );
	add_theme_support( 'automatic-feed-links' );
	add_theme_support( 'responsive-embeds' );
	add_theme_support( 'html5', [ 'search-form', 'comment-form', 'comment-list', 'gallery', 'caption', 'style', 'script' ] );
	add_theme_support( 'woocommerce', [ 'thumbnail_image_width' => 430, 'single_image_width' => 800 ] );
	register_nav_menus( [ 'primary' => 'উপরের মেনু', 'footer' => 'নিচের মেনু (দোকানের নিয়ম)' ] );
	$GLOBALS['content_width'] = 820;
} );

/** পেজের ভাষা ব্রাউজার আর Google-কে বলা। admin-এর ভাষা বদলায় না। */
add_filter( 'language_attributes', function ( $out ) {
	return is_admin() ? $out : ( nr_en() ? 'lang="en"' : 'lang="bn"' );
} );

add_action( 'wp_enqueue_scripts', function () {
	wp_enqueue_style( 'nooriyah', NR_URI . '/assets/site.css', [], NR_VER );
	wp_enqueue_script( 'nooriyah', NR_URI . '/assets/app.js', [], NR_VER, [ 'strategy' => 'defer' ] );
	wp_add_inline_script( 'nooriyah', 'window.NR=' . wp_json_encode( [
		'ajax'  => class_exists( 'WC_AJAX' ) ? WC_AJAX::get_endpoint( '%%endpoint%%' ) : '',
		'index' => rest_url( 'nooriyah/v1/search?v=' . ( function_exists( 'nr_catalog' ) ? nr_catalog()['made'] : 0 ) . ( nr_en() ? '&lang=en' : '' ) ),
		'cart'  => nr_cart_url(),
		'order' => function_exists( 'nr_one_page' ) && nr_one_page() ? wc_get_checkout_url() : '',
		'wa'    => nr_wa( '' ),
		// WooCommerce > Settings > Products-এ "ব্যাগে রাখলেই ব্যাগের পেজে যাবে" চালু থাকলে
		'go'    => 'yes' === get_option( 'woocommerce_cart_redirect_after_add' ) ? apply_filters( 'woocommerce_add_to_cart_redirect', nr_cart_url(), null ) : '',
	] ), 'before' );
} );

add_action( 'wp_head', function () {
	echo '<meta name="theme-color" content="#09784e">' . "\n";
	echo '<link rel="preload" href="' . esc_url( NR_URI . '/assets/fonts/anek-bangla-' . ( nr_en() ? 'latin' : 'bn' ) . '.woff2' ) . '" as="font" type="font/woff2" crossorigin>' . "\n";
	if ( ! has_site_icon() ) {
		echo '<link rel="icon" href="' . esc_url( NR_URI . '/assets/img/icon.png' ) . '" type="image/png">' . "\n";
	}
	if ( is_front_page() ) {
		nr_preload_slide();
	}
	echo "<script>document.documentElement.classList.add('js')</script>\n";
}, 2 );

add_filter( 'body_class', function ( $c ) {
	if ( nr_buybar_item() ) {
		$c[] = 'has-bar';
	}
	return $c;
} );

/** Elementor Pro-তে বানানো পুরোনো header বা footer যেন এই থিমেরটার জায়গায় না বসে। জায়গা দুটো থিমের বলে জানানো হয়, কিন্তু ব্যবহার করা হয় না। */
add_action( 'elementor/theme/register_locations', function ( $m ) {
	$m->register_location( 'header' );
	$m->register_location( 'footer' );
} );

/** পণ্যের পেজে ফোনের নিচে "ব্যাগে রাখুন" বার থাকবে কি না। */
function nr_buybar_item() {
	if ( ! function_exists( 'nr_item' ) || ! is_singular( 'product' ) ) {
		return null;
	}
	$item = nr_item( get_queried_object_id() );
	return $item && nr_own_form( $item ) && $item['sizes'][ $item['at'] ]['in'] ? $item : null;
}
