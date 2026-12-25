<?php
defined( 'ABSPATH' ) || exit;
get_header();
$woo = nr_needs_woo_js();
while ( have_posts() ) :
	the_post();
	$title = $woo && ( is_cart() || nr_ordering() ) ? 'আপনার ব্যাগ' : ( $woo && is_checkout() ? ( is_order_received_page() ? 'অর্ডার পেয়েছি' : 'অর্ডার দিন' ) : ( $woo && is_account_page() ? 'আমার অ্যাকাউন্ট' : get_the_title() ) );
	$built = class_exists( '\Elementor\Plugin' ) && 'builder' === get_post_meta( get_the_ID(), '_elementor_edit_mode', true );
	// হোমের NOORIYAH ব্লকগুলো নিজেরাই পুরো চওড়া, তাই বাড়তি কোনো বাক্স ছাড়া
	if ( is_front_page() && function_exists( 'nr_built_home' ) && nr_built_home() ) {
		the_content();
		continue;
	}
	if ( is_front_page() && nr_in_builder() && ! nr_opt( 'page_home' ) ) {
		echo '<div class="container"><p class="builder-note"><b>এটা আপনার পুরোনো হোম।</b> ক্রেতারা দেখেন নতুনটা, তাই এখানে বদলালে দোকানে দেখাবে না।' . ( function_exists( 'nr_home_waits' ) && nr_home_waits( get_the_ID() ) ? ' <a class="elementor-clickable" target="_top" href="' . esc_url( admin_url( 'post.php?post=' . get_the_ID() . '&action=elementor' ) ) . '">নতুন হোম খুলুন</a>' : '' ) . '</p></div>';
	}
	?>
	<?php if ( ! is_front_page() ) : ?>
<div class="container page-head"><h1><?php echo esc_html( $title ); ?></h1></div>
	<?php endif; ?>
<div class="container"><div class="<?php echo $woo ? 'shop-page' : ( $built ? 'built' : 'text' ); ?>"><?php the_content(); wp_link_pages(); ?></div></div>
	<?php
endwhile;
get_footer();
