<?php
/** Template Name: NOORIYAH: অর্ডার ট্র্যাক */
defined( 'ABSPATH' ) || exit;
get_header();
// phpcs:disable WordPress.Security.EscapeOutput
if ( function_exists( 'nr_track_card' ) ) :
	$x     = nr_help();
	$order = $x['wrong'] ? null : nr_linked_order();
	$form  = ( empty( $x['wrong']['all'] ) ? '' : '<p class="err-all" role="alert">' . esc_html( $x['wrong']['all'] ) . '</p>' )
		. '<form class="help-form" method="post" action="' . esc_url( get_permalink() ) . '">'
		. nr_ask_field( 'no', 'অর্ডার নম্বর', 'type="text" inputmode="numeric" autocomplete="off" required', $x )
		. nr_ask_field( 'phone', 'মোবাইল নম্বর', 'type="tel" autocomplete="tel" placeholder="01XXXXXXXXX" required', $x )
		. '<button class="btn btn-main" name="nr_track" value="1">কোথায় আছে দেখুন</button></form>';
	?>
<div class="container page-head"><h1><?php echo $order ? nr_t( 'অর্ডার ', 'Order ' ) . esc_html( nr_digits( ltrim( (string) $order->get_order_number(), '#' ) ) ) : 'অর্ডার ট্র্যাক'; ?></h1><?php echo $order ? '' : '<p>অর্ডার নম্বর আর যে মোবাইল নম্বরে অর্ডার করেছেন, দুটো লিখুন।</p>'; ?></div>
<div class="container help<?php echo $order ? ' help-one' : ''; ?>">
	<div class="help-main">
		<?php
		echo $order ? nr_track_card( $order ) . nr_my_orders( $order ) . nr_fold( 'অন্য অর্ডার দেখুন', $form ) : nr_my_orders() . $form;
		?>
	</div>
	<?php if ( ! $order ) : ?>
	<aside class="help-side">
		<h2>নম্বর মনে নেই?</h2>
		<p>যে মোবাইল নম্বরে অর্ডার করেছেন সেটা WhatsApp-এ লিখে দিন, খুঁজে বলে দেব।</p>
		<a class="btn btn-line" href="<?php echo esc_url( nr_wa( 'আসসালামু আলাইকুম, আমার অর্ডারটা কোথায় আছে জানতে চাই। মোবাইল নম্বর: ' ) ); ?>"><?php echo nr_known( 'wa' ); ?>WhatsApp করুন</a>
		<?php if ( nr_page( 'complaint' ) ) : ?>
		<a class="more" href="<?php echo esc_url( get_permalink( nr_page( 'complaint' ) ) ); ?>">অভিযোগ জানান<?php echo nr_icon( 'right' ); ?></a>
		<?php endif; ?>
	</aside>
	<?php endif; ?>
</div>
	<?php
endif;
get_template_part( 'templates/extra' );
get_footer();
