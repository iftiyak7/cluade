<?php
/**
 * দোকান, ক্যাটাগরি আর পণ্য খোঁজার পেজ।
 *
 * @version 8.6.0
 */
defined( 'ABSPATH' ) || exit;
get_header( 'shop' );
$cats   = nr_cats();
$whole  = is_shop() && ! is_search() && ! array_diff_key( $_GET, array_flip( [ 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid', 'gclid', 'ttclid', 'add-to-cart' ] ) ); // phpcs:ignore
$term   = is_product_category() ? get_queried_object() : null;
$here   = $term ? $term->slug : '';
$lead   = 'ডেলিভারি ' . nr_charge_line() . '। হাতে পেয়ে টাকা দিন।';
// phpcs:disable WordPress.Security.EscapeOutput
do_action( 'woocommerce_before_main_content' );
?>
<div class="container page-head">
	<h1><?php echo esc_html( $whole ? 'সব পণ্য' : ( $term ? ( $cats[ $here ]['name'] ?? $term->name ) : ( is_search() ? 'খোঁজার ফল: ' . get_search_query( false ) : woocommerce_page_title( false ) ) ) ); ?></h1>
	<p><?php echo esc_html( $term && ! empty( $cats[ $here ]['line'] ) ? $cats[ $here ]['line'] : $lead ); ?></p>
</div>
<nav class="catbar" aria-label="ক্যাটাগরি"><div class="container"><div class="tabs">
	<?php
	foreach ( $cats as $slug => $c ) {
		echo '<a class="tab" href="' . esc_url( $whole ? "#$slug" : $c['url'] ) . '"' . ( $slug === $here ? ' aria-current="true"' : '' ) . '>' . esc_html( $c['name'] ) . '</a>';
	}
	?>
</div></div></nav>
<div class="container">
<?php
woocommerce_output_all_notices();
if ( $whole ) {
	$first = true;
	$seen  = [];
	foreach ( $cats as $slug => $c ) {
		$items = array_filter( nr_items( [ $slug ] ), function ( $i ) use ( $slug ) {
			return $i['cat'] === $slug;
		} );
		$seen += $items;
		if ( ! $items ) {
			continue;
		}
		$more  = count( $items ) > 15 ? '<a class="more" href="' . esc_url( $c['url'] ) . '">সব ' . nr_bn( count( $items ) ) . 'টা দেখুন' . nr_icon( 'right' ) . '</a>' : '';
		echo '<section class="wall-sec" id="' . esc_attr( $slug ) . '" aria-labelledby="' . esc_attr( $slug ) . '-h"><header><h2 id="' . esc_attr( $slug ) . '-h">' . esc_html( $c['name'] ) . '</h2>' . ( $c['line'] ? '<p>' . esc_html( $c['line'] ) . '</p>' : '' ) . "$more</header>" . nr_cards( array_slice( $items, 0, 15 ), 'cards', $first ? 4 : 0 ) . '</section>';
		$first = false;
	}
	// কোনো তাকে নেই এমন পণ্যও যেন হারিয়ে না যায়
	$rest = array_diff_key( nr_items(), $seen );
	if ( $rest ) {
		echo '<section class="wall-sec" id="others" aria-labelledby="others-h"><header><h2 id="others-h">অন্যান্য</h2></header>' . nr_cards( $rest ) . '</section>';
	}
} else {
	if ( $term ) {
		$slugs = array_merge( [ $here ], get_terms( [ 'taxonomy' => 'product_cat', 'child_of' => $term->term_id, 'fields' => 'slugs' ] ) );
		$items = nr_items( $slugs );
	} elseif ( is_search() ) {
		$items = nr_find( get_search_query( false ) );
	} else {
		$items = [];
		while ( have_posts() ) {
			the_post();
			$i = nr_card_of( get_the_ID() );
			if ( $i ) {
				$items[ $i['key'] ] = $i;
			}
		}
	}
	if ( $items ) {
		echo '<section class="wall-sec">' . nr_cards( $items, 'cards', 4 ) . '</section>';
		if ( ! $term && ! is_search() ) {
			woocommerce_pagination();
		}
	} else {
		echo '<div class="empty sec"><p>এখানে কিছু পেলাম না। WhatsApp-এ ' . esc_html( nr_opt( 'phone' ) ) . ' নম্বরে জিজ্ঞেস করুন, থাকলে বলে দেব।</p><a class="btn btn-main" href="' . esc_url( nr_shop_url() ) . '">সব পণ্য দেখুন</a></div>';
	}
}
?>
</div>
<?php
do_action( 'woocommerce_after_main_content' );
get_footer( 'shop' );
