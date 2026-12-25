<?php
/**
 * NOORIYAH থিম।
 *
 * দাম, স্টক, অর্ডার আর ডেলিভারি চার্জ সবসময় WooCommerce থেকে আসে।
 * দোকানের ফোন, স্লাইড আর রিভিউ বদলানোর জায়গা: Appearance > Customize > NOORIYAH।
 */
defined( 'ABSPATH' ) || exit;

define( 'NR_VER', '1.6.1' );
define( 'NR_DIR', get_template_directory() );
define( 'NR_URI', get_template_directory_uri() );

foreach ( [ 'helpers', 'settings', 'cache', 'english', 'speed', 'setup', 'admin' ] as $nr_file ) {
	require NR_DIR . "/inc/$nr_file.php";
}
if ( class_exists( 'WooCommerce' ) ) {
	foreach ( [ 'preorder', 'bkash', 'catalog', 'cards', 'home', 'elementor', 'woo', 'onepage', 'sidebag', 'bangla' ] as $nr_file ) {
		require NR_DIR . "/inc/$nr_file.php";
	}
}
