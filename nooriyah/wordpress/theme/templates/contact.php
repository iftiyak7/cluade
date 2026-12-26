<?php
/** Template Name: NOORIYAH: যোগাযোগ */
defined( 'ABSPATH' ) || exit;
get_header();
$fb = nr_opt( 'facebook' );
?>
<div class="container page-head"><h1>একটা মেসেজ দিলেই হবে</h1><p>অর্ডার, অভিযোগ বা শুধু একটা প্রশ্ন, সবই এক নম্বরে। অভিযোগ হলে অর্ডারের তারিখ আর পণ্যের একটা ছবি বা ভিডিও সাথে দিন, ২৪ ঘণ্টার মধ্যে সিদ্ধান্ত জানাই।</p></div>
<section class="container" aria-label="যোগাযোগের ঠিকানা"><dl class="facts">
	<div><dt>ফোন ও WhatsApp</dt><dd><a href="<?php echo esc_url( nr_tel() ); ?>"><?php echo esc_html( nr_opt( 'phone' ) ); ?></a>, <?php echo esc_html( nr_opt( 'hours' ) ); ?></dd></div>
	<div><dt>ঠিকানা</dt><dd><?php echo esc_html( nr_opt( 'address' ) ); ?><?php if ( nr_opt( 'map' ) ) : ?>, <a href="<?php echo esc_url( nr_opt( 'map' ) ); ?>">ম্যাপে দেখুন</a><?php endif; ?></dd></div>
	<div><dt>ই-মেইল</dt><dd><a href="<?php echo esc_url( 'mailto:' . nr_opt( 'email' ) ); ?>"><?php echo esc_html( nr_opt( 'email' ) ); ?></a></dd></div>
	<?php if ( $fb ) : ?>
	<div><dt>Facebook</dt><dd><a href="<?php echo esc_url( $fb ); ?>"><?php echo esc_html( preg_replace( '#^https?://(www\.)?#', '', untrailingslashit( $fb ) ) ); ?></a></dd></div>
	<?php endif; ?>
</dl>
<?php
$nr_ways = nr_links( [ 'track', 'complaint' ] );
if ( $nr_ways ) {
	echo '<div class="acts ways">';
	foreach ( $nr_ways as $i => $l ) {
		echo '<a class="btn ' . ( $i ? 'btn-line' : 'btn-main' ) . '" href="' . esc_url( $l[0] ) . '">' . nr_icon( $i ? 'shield' : 'truck' ) . esc_html( $l[1] ) . '</a>'; // phpcs:ignore
	}
	echo '</div>';
}
?>
</section>
<?php
get_template_part( 'templates/extra' );
get_footer();
