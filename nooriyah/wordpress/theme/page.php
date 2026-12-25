<?php
defined( 'ABSPATH' ) || exit;
get_header();
$woo = nr_needs_woo_js();
while ( have_posts() ) :
	the_post();
	$title = $woo && ( is_cart() || nr_ordering() ) ? 'আপনার ব্যাগ' : ( $woo && is_checkout() ? ( is_order_received_page() ? 'অর্ডার পেয়েছি' : 'অর্ডার দিন' ) : ( $woo && is_account_page() ? 'আমার অ্যাকাউন্ট' : get_the_title() ) );
	$built = class_exists( '\Elementor\Plugin' ) && 'builder' === get_post_meta( get_the_ID(), '_elementor_edit_mode', true );
	?>
<div class="container page-head"><h1><?php echo esc_html( $title ); ?></h1></div>
<div class="container"><div class="<?php echo $woo ? 'shop-page' : ( $built ? 'built' : 'text' ); ?>"><?php the_content(); wp_link_pages(); ?></div></div>
	<?php
endwhile;
get_footer();
