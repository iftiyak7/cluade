<?php
/**
 * একটা পণ্যের পেজ।
 *
 * @version 3.6.0
 */
defined( 'ABSPATH' ) || exit;
global $product;
do_action( 'woocommerce_before_single_product' );
if ( post_password_required() ) {
	echo get_the_password_form(); // phpcs:ignore
	return;
}
$item = nr_item( $product->get_id() );
if ( ! $item ) {
	return;
}
$s      = $item['sizes'][ $item['at'] ];
$cats   = nr_cats();
$cat    = $cats[ $item['cat'] ] ?? null;
$pic    = nr_pic( $s, true );
$full   = $s['label'] ? "{$item['name']} ({$s['label']})" : $item['name'];
$alone  = 'simple' === $item['type'];
// phpcs:disable WordPress.Security.EscapeOutput
?>
<div id="product-<?php the_ID(); ?>" <?php wc_product_class( '', $product ); ?>>
<div class="container">
	<nav class="crumbs" aria-label="কোথায় আছেন"><ol><li><a href="<?php echo esc_url( nr_shop_url() ); ?>">দোকান</a></li><?php echo $cat ? '<li><a href="' . esc_url( $cat['url'] ) . '">' . esc_html( $cat['name'] ) . '</a></li>' : ''; ?><li aria-current="page"><?php echo esc_html( $item['name'] ); ?></li></ol></nav>
	<?php woocommerce_output_all_notices(); ?>
	<div class="prod">
		<div class="prod-show">
			<div class="prod-wall<?php echo $pic[3] ? '' : ' photo'; ?>"<?php echo $item['warm'] ? ' data-warm' : ''; ?>>
				<span class="edge" aria-hidden="true"></span>
				<div class="stand"><img id="shot" src="<?php echo esc_url( $pic[0] ); ?>" alt="<?php echo esc_attr( "NOORIYAH $full" ); ?>" width="<?php echo (int) $pic[1]; ?>" height="<?php echo (int) $pic[2]; ?>" style="--s:<?php echo (int) $pic[4]; ?>" fetchpriority="high"></div>
			</div>
			<?php
			$gallery = $product->get_gallery_image_ids();
			if ( $gallery ) {
				echo '<ul class="shots"><li><a href="' . esc_url( $pic[0] ) . '" data-shot data-cut="' . (int) $pic[3] . '"><img src="' . esc_url( nr_pic( $s )[0] ) . '" alt="" width="80" height="80" loading="lazy"></a></li>';
				foreach ( $gallery as $g ) {
					echo '<li><a href="' . esc_url( wp_get_attachment_image_url( $g, 'woocommerce_single' ) ) . '" data-shot data-cut="0">' . wp_get_attachment_image( $g, 'woocommerce_gallery_thumbnail' ) . '</a></li>';
				}
				echo '</ul>';
			}
			?>
		</div>
		<div>
			<div class="buy">
				<h1 class="product_title"><?php echo esc_html( $item['name'] ); ?></h1>
				<?php
				if ( $item['short'] ) {
					echo '<p class="short">' . esc_html( $item['short'] ) . '</p>';
				}
				if ( $item['lab'] ) {
					echo '<p class="lab-line">' . nr_icon( 'lab' ) . 'যবিপ্রবি (JUST) ল্যাবে পরীক্ষিত</p>';
				}
				?>
				<div class="now" aria-live="polite"><?php echo ! nr_own_form( $item ) ? '<span class="price">' . $product->get_price_html() . '</span>' : ( $s['in'] || $s['ask'] ? nr_price( $s ) : '<p class="ask">এখন স্টকে নেই</p>' ); ?></div>
				<?php
				echo nr_pre_line( $product );
				// প্রতি সাইজ আলাদা পণ্য হলে সাইজের বোতাম সেই পণ্যের নিজের পেজে নিয়ে যায়
				if ( $alone && ! $item['one'] ) {
					echo '<div class="sizes" role="group" aria-label="সাইজ"><b class="sizes-h">সাইজ</b><div class="sizes-in">';
					foreach ( $item['sizes'] as $x ) {
						$inner = esc_html( $x['label'] ) . ( $x['in'] ? ( isset( $x['pre'] ) && ! isset( $s['pre'] ) ? '<small>প্রি-অর্ডার</small>' : '' ) : '<small>স্টকে নেই</small>' );
						echo '<a class="size size-link' . ( $x['in'] ? '' : ' off' ) . '" href="' . esc_url( $x['url'] ) . '"' . ( $x['id'] === $s['id'] ? ' aria-current="true"' : '' ) . "><span>$inner</span></a>";
					}
					echo '</div></div>';
				}
				if ( ! nr_own_form( $item ) ) {
					woocommerce_template_single_add_to_cart();
				} elseif ( $s['in'] ) {
					get_template_part( 'templates/buy', null, [ 'item' => $item, 's' => $s, 'full' => $full ] );
				} else {
					echo '<div class="buy-row"><a class="btn btn-main" href="' . esc_url( nr_wa( null === $s['price'] ? "আসসালামু আলাইকুম, $full-এর দাম জানতে চাই।" : "আসসালামু আলাইকুম, $full আবার এলে জানাবেন।" ) ) . '">' . nr_known( 'wa' ) . ( null === $s['price'] ? 'দাম জেনে নিন' : 'এলে জানাতে বলুন' ) . '</a></div>';
				}
				if ( ! $item['gone'] ) {
					echo nr_road( true ) . '<p class="ship">' . nr_icon( 'truck' ) . 'ডেলিভারি ' . esc_html( nr_charge_now( 0 ) ) . '</p>' . ( nr_points()['on'] ? '<p class="ship">' . nr_icon( 'gift' ) . '<span>' . nr_points_rule() . '</span></p>' : '' ) . '<p class="open-first">ডেলিভারিকর্মীর সামনেই প্যাকেট খুলে দেখুন। ভাঙা, লিক বা ভুল হলে তখনই ফেরত দিন, কোনো চার্জ লাগবে না।</p>';
				}
				// প্লাগইন যা যোগ করে (Pixel, প্রি-অর্ডার ইত্যাদি) আর Google-এর জন্য পণ্যের তথ্য
				do_action( 'woocommerce_single_product_summary' );
				?>
			</div>
			<?php
			$facts = [];
			foreach ( nr_fact_names() as $k => $name ) {
				if ( 'use' === $k && $item['lab'] ) {
					$facts['ল্যাব'] = 'যবিপ্রবি (JUST) ল্যাবে পরীক্ষিত।';
				}
				if ( ! empty( $item['facts'][ $k ] ) ) {
					$facts[ $name ] = $item['facts'][ $k ];
				}
			}
			if ( $facts ) {
				echo '<section class="idcard" aria-labelledby="id-h"><h2 id="id-h">যা জেনে কিনবেন</h2><dl class="facts">';
				foreach ( $facts as $name => $text ) {
					echo '<div><dt>' . esc_html( $name ) . '</dt><dd>' . esc_html( $text ) . '</dd></div>';
				}
				echo '</dl></section>';
			}

			// WooCommerce-এর বিবরণ, রিভিউ আর প্লাগইনের ট্যাব
			$folds = '';
			foreach ( apply_filters( 'woocommerce_product_tabs', [] ) as $key => $tab ) {
				if ( empty( $tab['callback'] ) || 'additional_information' === $key ) {
					continue;
				}
				ob_start();
				call_user_func( $tab['callback'], $key, $tab );
				$html = trim( ob_get_clean() );
				if ( 'description' === $key && nr_en() && nr_isbn( $html ) ) {
					// লম্বা বিবরণ English-এ লেখা না থাকলে বাংলাটা না দেখানোই ভালো
					$own  = trim( (string) $product->get_meta( '_nooriyah_en_more' ) );
					$left = [];
					nr_english_html( $html, $left );
					$html = $own ? wpautop( esc_html( $own ) ) : ( $left ? '' : $html );
				}
				if ( $html ) {
					$folds .= nr_fold( 'description' === $key ? 'বিস্তারিত' : ( 'reviews' === $key ? 'রিভিউ' : wp_strip_all_tags( $tab['title'] ) ), "<div class=\"text\">$html</div>" );
				}
			}
			$qa = $item['faq'];
			$qa[] = [ ( 'gur' === $item['cat'] ? '' : 'যশোরে ' ) . "{$item['name']} কোথায় পাব?", 'যশোর সদরের জামরুলতলার দোকান NOORIYAH-এ। ' . nr_opt( 'phone' ) . ' নম্বরে কল বা WhatsApp করলে সারা দেশে ক্যাশ অন ডেলিভারিতে পাঠাই।' ];
			$qa[] = [ 'ভেজাল পেলে কি টাকা ফেরত পাব?', 'ডেলিভারির ' . nr_days() . 'ের মধ্যে ভেজাল পেলে বা ভিডিওতে যেমন দেখানো হয়েছে তেমন না হলে বদলে দেওয়া হয় বা পুরো টাকা ফেরত দেওয়া হয়।' ];
			foreach ( $qa as $x ) {
				$folds .= nr_fold( $x[0], '<p>' . esc_html( $x[1] ) . '</p>' );
			}
			echo '<section class="qa" aria-labelledby="qa-h"><h2 id="qa-h">আরও জানতে চাইলে</h2><div class="folds">' . $folds . '</div></section>';
			?>
		</div>
	</div>
</div>
<?php
$others = nr_items( $item['cat'] ? [ $item['cat'] ] : [], 0, [ $item['key'] => 1 ], false, false );
$others = array_slice( nr_one_each( $others + nr_items( [], 0, [ $item['key'] => 1 ], true, false ) ), 0, 5, true );
if ( $others ) {
	echo '<section class="sec also" aria-labelledby="also-h"><div class="container"><div class="sec-head"><h2 id="also-h">সাথে নিতে পারেন</h2><a class="more" href="' . esc_url( $cat['url'] ?? nr_shop_url() ) . '">সব দেখুন' . nr_icon( 'right' ) . '</a></div>' . nr_cards( $others, 'cards rail' ) . '</div></section>';
}
do_action( 'woocommerce_after_single_product_summary' );
?>
</div>
<?php
do_action( 'woocommerce_after_single_product' );
