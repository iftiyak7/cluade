<?php
/** হোম। অংশগুলো inc/home.php থেকে আসে: হয় থিমের নিজের সাজ, নয়তো Elementor-এ দোকানদার যেভাবে সাজিয়েছেন। */
defined( 'ABSPATH' ) || exit;
get_header();
if ( ! function_exists( 'nr_catalog' ) ) {
	echo '<div class="container page-head"><h1>NOORIYAH</h1><p>দোকান দেখাতে WooCommerce প্লাগইন চালু করুন।</p></div>';
	get_footer();
	return;
}
if ( nr_home_by_builder() ) {
	ob_start();
	while ( have_posts() ) {
		the_post();
		the_content();
	}
	$nr_html = ob_get_clean();
} else {
	$nr_html = nr_home_html();
}
// phpcs:disable WordPress.Security.EscapeOutput
echo ( false === stripos( $nr_html, '<h1' ) ? '<h1 class="visually-hidden">NOORIYAH: মধু, ঘানির সরিষার তেল, খেজুর গুড় আর মসলা</h1>' . "\n" : '' ) . $nr_html;
get_footer();
