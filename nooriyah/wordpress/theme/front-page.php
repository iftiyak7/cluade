<?php
/** হোম। কোন পণ্য কোথায় দেখাবে তা WooCommerce-এর বিক্রি আর ক্যাটাগরি থেকে আসে। */
defined( 'ABSPATH' ) || exit;
get_header();
if ( ! function_exists( 'nr_catalog' ) ) {
	echo '<div class="container page-head"><h1>NOORIYAH</h1><p>দোকান দেখাতে WooCommerce প্লাগইন চালু করুন।</p></div>';
	get_footer();
	return;
}
$slides = nr_slides();
$shop   = nr_shop_url();
$cats   = nr_cats();
$total  = count( nr_items() );
$tested = count( nr_tested() );
$waves  = [ 'M0 18C60 2 130 40 220 34S330 6 400 24', 'M0 34C70 48 130 8 220 14S340 44 400 22' ];
// phpcs:disable WordPress.Security.EscapeOutput
?>
<section class="slider container" aria-roledescription="স্লাইডার" aria-label="এখনকার আয়োজন" data-slider>
	<h1 class="visually-hidden">NOORIYAH: যশোরের মধু, ঘানির সরিষার তেল, খেজুর গুড় আর মসলা</h1>
	<ul class="track" tabindex="-1">
	<?php foreach ( $slides as $i => $s ) : ?>
		<li class="slide" role="group" aria-roledescription="স্লাইড" aria-label="<?php echo nr_bn( count( $slides ) ) . 'টির ' . nr_bn( $i + 1 ) . ' নম্বর'; ?>">
			<a class="slide-pic" href="<?php echo esc_url( $s['url'] ); ?>" tabindex="-1"><picture><source media="(max-width: 47.99rem)" srcset="<?php echo esc_url( $s['phone'][0] ); ?>" width="<?php echo (int) $s['phone'][1]; ?>" height="<?php echo (int) $s['phone'][2]; ?>"><img src="<?php echo esc_url( $s['src'] ); ?>"<?php echo $s['set'] ? ' srcset="' . esc_attr( $s['set'] ) . '" sizes="(max-width: 90rem) 100vw, 1360px"' : ''; ?> width="1280" height="543" alt="<?php echo esc_attr( $s['alt'] ); ?>"<?php echo $i ? ' loading="lazy"' : ' fetchpriority="high"'; ?>></picture></a>
			<svg class="cut-w" viewBox="0 0 2560 1086" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path class="cut-edge" d="<?php echo esc_attr( $s['cut'] ); ?>"/><path class="cut-fill" d="<?php echo esc_attr( $s['cut'] ); ?>L-900 1086L-900 0Z"/></svg>
			<svg class="cut-p" viewBox="0 0 400 48" preserveAspectRatio="none" aria-hidden="true"><path class="cut-edge" d="<?php echo $waves[ $i % 2 ]; ?>"/><path class="cut-fill" d="<?php echo $waves[ $i % 2 ]; ?>V49H0Z"/></svg>
			<div class="slide-copy">
				<h2><?php echo esc_html( $s['h'] ); ?></h2>
				<p><?php echo esc_html( $s['p'] ); ?></p>
				<div class="slide-buy"><?php echo $s['size'] ? nr_price( $s['size'] ) : ''; ?><a class="btn btn-lime" href="<?php echo esc_url( $s['url'] ); ?>"><?php echo esc_html( $s['go'] ); ?></a></div>
			</div>
		</li>
	<?php endforeach; ?>
	</ul>
	<?php if ( count( $slides ) > 1 ) : ?>
	<button class="arrow arrow-prev" type="button" data-go="-1" aria-label="আগের স্লাইড" hidden><?php echo nr_icon( 'left' ); ?></button>
	<button class="arrow arrow-next" type="button" data-go="1" aria-label="পরের স্লাইড" hidden><?php echo nr_icon( 'right' ); ?></button>
	<div class="dots" hidden>
		<?php foreach ( $slides as $i => $s ) : ?>
		<button type="button" data-dot="<?php echo (int) $i; ?>" aria-label="<?php echo esc_attr( nr_bn( $i + 1 ) . ' নম্বর স্লাইড: ' . $s['h'] ); ?>"<?php echo $i ? '' : ' aria-current="true"'; ?>></button>
		<?php endforeach; ?>
		<button class="hold" type="button" data-hold aria-label="স্লাইড থামান"><span class="on-play"><?php echo nr_icon( 'pause' ); ?></span><span class="on-hold"><?php echo nr_icon( 'play' ); ?></span></button>
	</div>
	<?php endif; ?>
</section>

<section class="facts-bar" aria-label="যে কথাগুলো দিই">
	<ul class="container">
		<li><?php echo nr_icon( 'cash' ); ?><div><b>হাতে পেয়ে টাকা দিন</b><span>ক্যাশ অন ডেলিভারি</span></div></li>
		<li><?php echo nr_icon( 'truck' ); ?><div><b>যশোর শহরে <?php echo esc_html( nr_opt( 'charge_in' ) ); ?> ডেলিভারি</b><span>সারা দেশে <?php echo esc_html( nr_opt( 'charge_out' ) ); ?></span></div></li>
		<li><?php echo nr_icon( 'shield' ); ?><div><b>ভেজালে টাকা ফেরত</b><span>ডেলিভারির <?php echo esc_html( nr_days() ); ?>ের মধ্যে</span></div></li>
		<?php if ( $tested ) : ?>
		<li><?php echo nr_icon( 'lab' ); ?><div><b><?php echo nr_bn( $tested ); ?>টি পণ্য ল্যাবে পরীক্ষিত</b><span>যবিপ্রবি (JUST) ল্যাবে</span></div></li>
		<?php endif; ?>
	</ul>
</section>

<section class="sec cats-sec" aria-labelledby="cats-h">
	<div class="container">
		<h2 id="cats-h">কী খুঁজছেন?</h2>
		<ul class="cats">
			<?php
			foreach ( array_slice( $cats, 0, 7 ) as $c ) {
				if ( $c['pic'] ) {
					$pic = nr_img( $c['pic'] . '-s' );
				} else {
					$src = $c['image'] ? wp_get_attachment_image_url( $c['image'], 'woocommerce_thumbnail' ) : wc_placeholder_img_src();
					$pic = '<img src="' . esc_url( $src ) . '" alt="" width="430" height="430">';
				}
				echo '<li' . ( $c['warm'] ? ' data-warm' : '' ) . '><a href="' . esc_url( $c['url'] ) . '"><span class="cpic' . ( $c['pic'] ? '' : ' photo' ) . "\">$pic</span>" . esc_html( $c['name'] ) . '</a></li>';
			}
			?>
			<li><a href="<?php echo esc_url( $shop ); ?>"><span class="cpic cat-all"><?php echo nr_bn( $total ); ?>টা</span>সব পণ্য</a></li>
		</ul>
	</div>
</section>

<?php $best = nr_items( [], 4, [], true, false ); ?>
<section class="sec best" aria-labelledby="best-h">
	<div class="container">
		<div class="sec-head"><h2 id="best-h">বেশি বিক্রি হচ্ছে</h2><a class="more" href="<?php echo esc_url( $shop ); ?>">সব দেখুন<?php echo nr_icon( 'right' ); ?></a></div>
		<?php echo nr_cards( $best, 'cards', 0, '<li class="all-tile"><a href="' . esc_url( $shop ) . '"><b>সব ' . nr_bn( $total ) . 'টা পণ্য দেখুন</b>' . nr_icon( 'right' ) . '</a></li>' ); ?>
	</div>
</section>

<?php
$promos = [];
foreach ( nr_known( 'promos' ) as $i => $made ) {
	$n    = $i + 1;
	$item = nr_item( nr_opt( "promo{$n}_product" ) );
	if ( ! $item || $item['gone'] ) {
		continue;
	}
	$s        = $item['sizes'][ $item['pick'] ];
	$own      = nr_opt( "promo{$n}_image" ) ? wp_get_attachment_image_url( nr_opt( "promo{$n}_image" ), 'large' ) : '';
	$same     = (int) nr_opt( "promo{$n}_product" ) === $made['product'];
	$pic      = nr_pic( $s, true );
	$promos[] = '<a class="promo"' . ( $item['warm'] ? ' data-warm' : '' ) . ' href="' . esc_url( $s['url'] ) . '"><span class="promo-copy"><b>' . esc_html( nr_opt( "promo{$n}_heading" ) ) . '</b><span>' . esc_html( nr_opt( "promo{$n}_text" ) ) . '</span>' . nr_price( $s ) . '</span>'
		. ( $own || ! $same ? '<img src="' . esc_url( $own ?: $pic[0] ) . '" alt="" width="720" height="480" loading="lazy">' : nr_img( $made['pic'], '', 'loading="lazy"' ) ) . '</a>';
}
if ( $promos ) {
	echo '<section class="promos container" aria-label="আরও দেখুন">' . implode( "\n", $promos ) . '</section>';
}

/** দুই তাক মিলিয়ে পাঁচটা: উপরে যেগুলো দেখানো হয়েছে সেগুলো শেষে। */
$mix = function ( $first, $second ) use ( $best ) {
	$a = nr_items( $first, 0, $best, false, false );
	$b = nr_items( $second, 0, $best, false, false );
	$a = array_slice( $a, 0, max( 2, 5 - count( $b ) ), true );
	return array_slice( $a + $b + nr_items( array_merge( $first, $second ), 0, [], false, false ), 0, 5, true );
};
if ( isset( $cats['honey'] ) ) {
	nr_row( 'honey', $cats['honey']['name'], $cats['honey']['url'], nr_items( [ 'honey' ], 5 ) );
}
if ( isset( $cats['oil'], $cats['spices'] ) ) {
	nr_row( 'kitchen', "{$cats['oil']['name']} ও {$cats['spices']['name']}", $cats['spices']['url'], $mix( [ 'oil' ], [ 'spices' ] ) );
}
if ( isset( $cats['dates'], $cats['nuts-seeds'] ) ) {
	nr_row( 'nuts', "{$cats['dates']['name']}, {$cats['nuts-seeds']['name']}", $cats['nuts-seeds']['url'], $mix( [ 'dates' ], [ 'nuts-seeds' ] ) );
}
$rules = nr_page( 'verify' ) ?: nr_page( 'returns' );
?>

<section class="assure sec" aria-labelledby="assure-h">
	<div class="container">
		<div class="sec-head"><h2 id="assure-h">কথা না মিললে <?php echo esc_html( nr_days() ); ?>ে ফেরত</h2><?php echo $rules ? '<a class="more" href="' . esc_url( get_permalink( $rules ) ) . '">পুরো নিয়ম' . nr_icon( 'right' ) . '</a>' : ''; ?></div>
		<ul>
			<li><?php echo nr_icon( 'open' ); ?><div><h3>সামনেই খুলে দেখুন</h3><p>ডেলিভারিকর্মী থাকতেই প্যাকেট খুলুন। ভাঙা, লিক বা ভুল হলে তখনই ফেরত দিন।</p></div></li>
			<li><?php echo nr_icon( 'shield' ); ?><div><h3>ভেজাল হলে পুরো টাকা</h3><p>দোষ আমাদের হলে সিল ভাঙা থাকলেও ফেরত নিই, কুরিয়ার খরচও আমাদের।</p></div></li>
			<li><?php echo nr_icon( 'lab' ); ?><div><h3>ল্যাবের কথা শুধু যেটার হয়েছে</h3><p>পরীক্ষিত <?php echo nr_bn( $tested ); ?>টা পণ্যে চিহ্ন দেওয়া আছে। বাকিগুলোতে ল্যাবের দাবি করি না।</p></div></li>
		</ul>
	</div>
</section>

<?php
$quotes = '';
foreach ( [ 1, 2, 3 ] as $i ) {
	if ( trim( nr_opt( "review{$i}_text" ) ) ) {
		$quotes .= '<figure><blockquote>' . esc_html( nr_opt( "review{$i}_text" ) ) . '</blockquote><figcaption><strong>' . esc_html( nr_opt( "review{$i}_who" ) ) . '</strong>' . esc_html( nr_opt( "review{$i}_what" ) ) . '</figcaption></figure>';
	}
}
if ( $quotes ) {
	echo '<section class="reviews sec" aria-labelledby="rev-h"><div class="container"><h2 id="rev-h">হাতে পেয়ে যা লিখেছেন</h2><div class="quotes">' . $quotes . '</div></div></section>';
}
get_footer();
