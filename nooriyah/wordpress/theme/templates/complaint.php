<?php
/** Template Name: NOORIYAH: অভিযোগ */
defined( 'ABSPATH' ) || exit;
get_header();
// phpcs:disable WordPress.Security.EscapeOutput
if ( function_exists( 'nr_complaints_html' ) ) :
	$x     = nr_help();
	$told  = $x['wrong'] ? null : nr_linked_complaint();
	$order = $told ? null : nr_linked_order();
	$call  = '<a class="btn btn-line" href="' . esc_url( nr_tel() ) . '">' . nr_icon( 'phone' ) . esc_html( nr_opt( 'phone' ) ) . '</a>';
	if ( $told ) :
		$no  = nr_digits( $told->ID );
		$new = 'new' === nr_state( $told );
		?>
<div class="container page-head"><h1><?php echo $new ? 'অভিযোগ পেয়েছি' : 'আপনার অভিযোগ'; ?></h1><?php echo $new ? '<p>২৪ ঘণ্টার মধ্যে দেখে ফোন বা WhatsApp-এ জানাব। এই পেজেও দেখতে পাবেন।</p>' : ''; ?></div>
<div class="container help">
	<div class="help-main" data-keep="<?php echo esc_attr( $told->ID ); ?>" data-key="<?php echo esc_attr( nr_complaint_key( $told ) ); ?>" data-kind="no">
		<?php echo nr_complaints_html( [ $told ] ); ?>
		<p>প্যাকেট খোলার ভিডিও থাকলে WhatsApp-এ পাঠান, তাতে তাড়াতাড়ি মেটে।</p>
		<div class="acts"><a class="btn btn-main" href="<?php echo esc_url( nr_wa( nr_t( "আসসালামু আলাইকুম, আমার অভিযোগ নম্বর {$no}।", "Assalamu alaikum, my complaint number is $no." ) ) ); ?>"><?php echo nr_known( 'wa' ); ?>ভিডিও পাঠান</a><?php echo $call; ?></div>
	</div>
</div>
	<?php else : ?>
<div class="container page-head"><h1>অভিযোগ জানান</h1><p>২৪ ঘণ্টার মধ্যে দেখে জানাই। দোষ আমাদের হলে কুরিয়ার খরচও আমাদের।</p></div>
<div class="container help">
	<div class="help-main">
		<section class="mine" data-kept="no" hidden><h2>আপনার আগের অভিযোগ</h2><ul></ul></section>
		<?php echo empty( $x['wrong']['all'] ) ? '' : '<p class="err-all" role="alert">' . esc_html( $x['wrong']['all'] ) . '</p>'; ?>
		<form class="help-form" method="post" enctype="multipart/form-data" data-tell>
			<?php if ( $order ) : ?>
			<p class="about-order"><?php echo nr_icon( 'bag' ) . '<b>' . nr_t( 'অর্ডার ' . nr_digits( ltrim( (string) $order->get_order_number(), '#' ) ), 'Order ' . ltrim( (string) $order->get_order_number(), '#' ) ) . '</b>'; ?></p>
			<?php endif; ?>
			<fieldset class="sizes"<?php echo isset( $x['wrong']['what'] ) ? ' aria-describedby="bad-what"' : ''; ?>><legend>কী হয়েছে?</legend><div class="sizes-in">
				<?php
				foreach ( nr_troubles() as $k => $name ) {
					echo '<label class="size"><input type="radio" name="nr_what" value="' . esc_attr( $k ) . '" required' . checked( $x['was']['what'] ?? '', $k, false ) . '><span>' . esc_html( $name ) . '</span></label>';
				}
				?>
			</div><?php echo isset( $x['wrong']['what'] ) ? '<p class="err" id="bad-what">' . esc_html( $x['wrong']['what'] ) . '</p>' : ''; ?></fieldset>
			<?php
			echo nr_ask_field( 'text', 'একটু খুলে লিখুন', 'rows="4" maxlength="3000" required', $x, true );
			?>
			<div class="field snaps"><label for="nr_pics">ছবি <span class="note">(থাকলে, <?php echo nr_bn( NR_SHOTS ); ?>টা পর্যন্ত)</span></label><input id="nr_pics" name="nr_pics[]" type="file" accept="image/jpeg,image/png,image/webp" multiple data-pics="<?php echo (int) NR_SHOTS; ?>"><div class="snaps-in"><span data-shots></span><label class="snap-add" for="nr_pics"><?php echo nr_icon( 'plus' ); ?>ছবি দিন</label></div></div>
			<?php
			if ( ! $order ) {
				echo nr_ask_field( 'name', 'আপনার নাম', 'type="text" autocomplete="name" required', $x )
					. nr_ask_field( 'phone', 'মোবাইল নম্বর', 'type="tel" autocomplete="tel" placeholder="01XXXXXXXXX" required', $x )
					. nr_ask_field( 'no', 'অর্ডার নম্বর <span class="note">(মনে থাকলে)</span>', 'type="text" inputmode="numeric" autocomplete="off"', $x );
			}
			?>
			<p class="visually-hidden" aria-hidden="true"><label>Website <input type="text" name="nr_site" tabindex="-1" autocomplete="off"></label></p>
			<button class="btn btn-main" name="nr_tell" value="1">অভিযোগ পাঠান</button>
		</form>
	</div>
	<aside class="help-side">
		<h2>কথা বলতে চান?</h2>
		<p>কল ধরি <?php echo esc_html( nr_opt( 'hours' ) ); ?>। WhatsApp-এ যেকোনো সময় লিখে রাখুন।</p>
		<div class="acts"><a class="btn btn-line" href="<?php echo esc_url( nr_wa( 'আসসালামু আলাইকুম, একটা অভিযোগ আছে।' ) ); ?>"><?php echo nr_known( 'wa' ); ?>WhatsApp করুন</a><?php echo $call; ?></div>
		<?php if ( nr_page( 'verify' ) ) : ?>
		<a class="more" href="<?php echo esc_url( get_permalink( nr_page( 'verify' ) ) ); ?>">কী হলে ফেরত পাবেন<?php echo nr_icon( 'right' ); ?></a>
		<?php endif; ?>
	</aside>
</div>
		<?php
	endif;
endif;
get_template_part( 'templates/extra' );
get_footer();
