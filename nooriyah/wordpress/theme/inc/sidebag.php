<?php
/**
 * পাশ থেকে খোলা ব্যাগ।
 * ব্যাগে চাপলে বা কিছু রাখলে ডান পাশ থেকে খোলে: পণ্য, পরিমাণ, সাথে নেওয়ার জিনিস আর "অর্ডার করুন"। পেজ ছাড়তে হয় না।
 * হিসাব আর স্টক WooCommerce-এর। ব্যাগ আর অর্ডারের পেজে এটা থাকে না, সেখানে পুরো ব্যাগটাই পেজে।
 * script না চললে ব্যাগের লিংক আগের মতো ব্যাগের পেজেই যায়। বন্ধ করা যায় Customize > NOORIYAH > দোকান থেকে।
 */
defined( 'ABSPATH' ) || exit;

function nr_side_bag() {
	return (bool) nr_opt( 'side_bag' );
}
function nr_side_here() {
	return nr_side_bag() && ! is_cart() && ! is_checkout() && ! nr_in_builder();
}

/** সাথে নেওয়ার মতো জিনিস: পণ্যে "Cross-sells" দেওয়া থাকলে আগে সেগুলো, তারপর যা বেশি বিক্রি হয়। ব্যাগে যা আছে তার অন্য সাইজ না। */
function nr_bag_ideas( $empty, $limit = 6 ) {
	$have  = [];
	$first = [];
	if ( ! $empty ) {
		foreach ( WC()->cart->get_cart() as $line ) {
			$have[ nr_item( $line['data']->get_id() )['key'] ?? '' ] = true;
		}
		foreach ( WC()->cart->get_cross_sells() as $id ) {
			$i = nr_card_of( $id );
			if ( $i ) {
				$first[] = $i + [ 'fam' => $i['key'] ];
			}
		}
	}
	$all = array_filter( array_merge( $first, array_values( nr_items( [], 0, [], true, false ) ) ), function ( $i ) use ( $have ) {
		return ! $i['hidden'] && ! $i['gone'] && empty( $have[ $i['fam'] ] ) && $i['sizes'][ $i['pick'] ]['in'] && nr_own_form( $i );
	} );
	return array_slice( nr_one_each( $all ), 0, $limit );
}

/** ভেতরের সবটা। $empty: জমা রাখা পেজে সবসময় খালি ব্যাগটাই থাকে, ক্রেতার নিজেরটা script এনে বসায়। */
function nr_bag_html( $gone = '', $fresh = false, $empty = false ) {
	$cart  = $empty ? null : WC()->cart;
	$none  = ! $cart || $cart->is_empty();
	$lines = $cart ? nr_order_lines( $gone, $fresh ) : '';
	$html  = '<div class="bag-scroll">' . ( $none && ! $gone ? '' : $lines );
	if ( $none ) {
		$html .= '<div class="bag-none"><span>' . nr_icon( 'bag' ) . '</span><p>' . nr_t( 'ব্যাগ এখনো খালি', 'Your cart is empty' ) . '</p><a class="btn btn-main" href="' . esc_url( nr_shop_url() ) . '">' . nr_t( 'দোকান ঘুরে দেখুন', 'Browse the shop' ) . '</a></div>';
	}
	$ideas = nr_bag_ideas( $none );
	if ( $ideas ) {
		$html .= '<section class="bag-more"><h3>' . ( $none ? nr_t( 'বেশি বিক্রি হয়', 'Best sellers' ) : nr_t( 'এগুলোও নিতে পারেন', 'You may also like' ) ) . '</h3><ul>';
		foreach ( $ideas as $i ) {
			$s     = $i['sizes'][ $i['pick'] ];
			$html .= '<li' . ( $i['warm'] ? ' data-warm' : '' ) . '><a class="cpic' . ( nr_pic( $s )[3] ? '' : ' photo' ) . '" href="' . esc_url( $s['url'] ) . '" tabindex="-1" aria-hidden="true">' . nr_pic_html( $s ) . '</a><a class="pname" href="' . esc_url( $s['url'] ) . '">' . esc_html( $i['name'] ) . '</a>' . nr_price( $s ) . nr_add_button( $i, $s ) . '</li>';
		}
		$html .= '</ul></section>';
	}
	$html .= '</div>';
	if ( ! $none ) {
		$cut   = (float) $cart->get_discount_total() + ( $cart->display_prices_including_tax() ? (float) $cart->get_discount_tax() : 0 );
		$html .= '<div class="bag-foot"><p class="bag-sum"><span>' . nr_t( 'পণ্যের দাম', 'Subtotal' ) . '</span><b>' . nr_taka( round( (float) $cart->get_displayed_subtotal() ) ) . '</b></p>'
			. ( $cut > 0 ? '<p class="bag-cut"><span>' . nr_t( 'কুপনে ছাড়', 'Coupon discount' ) . '</span><b>−' . nr_taka( round( $cut ) ) . '</b></p>' : '' )
			. '<p class="bag-ship">' . nr_icon( 'truck' ) . '<span>ডেলিভারি ' . esc_html( nr_charge_now( round( (float) $cart->get_displayed_subtotal() ) ) ) . '</span></p>'
			. '<a class="btn btn-main" href="' . esc_url( wc_get_checkout_url() ) . '" data-bag-go>' . nr_t( 'অর্ডার করুন', 'Place order' ) . '</a>'
			. '<button class="bag-on" type="button" data-close>' . nr_t( 'আরও কিনুন', 'Keep shopping' ) . '</button></div>';
	}
	return '<div class="nr-bag" data-lang="' . ( nr_en() ? 'en' : 'bn' ) . '" data-hash="' . esc_attr( $cart ? $cart->get_cart_hash() : '' ) . "\">$html</div>";
}

add_filter( 'woocommerce_add_to_cart_fragments', function ( $f ) {
	if ( nr_side_bag() && WC()->cart ) {
		$f['div.nr-bag'] = nr_bag_html( ...apply_filters( 'nr_changed', [ '', false ] ) );
	}
	return $f;
} );
/** উত্তরটা বড় হলে আগেই বেরিয়ে যেত, আর WooCommerce তখন ব্যাগের cookie বদলাতে পারে না। cookie পুরোনো থাকলে পাশের ব্যাগও পুরোনোটা দেখাত। */
function nr_hold_reply( $f ) {
	if ( defined( 'WC_DOING_AJAX' ) && nr_side_bag() ) {
		ob_start();
	}
	return $f;
}
add_filter( 'woocommerce_add_to_cart_fragments', 'nr_hold_reply' );
add_filter( 'woocommerce_update_order_review_fragments', 'nr_hold_reply' );

/** পরিমাণ বদলানো, সরানো আর ফিরিয়ে আনা। এই header অন্য সাইট থেকে পাঠানো যায় না, তাই কেউ বাইরে থেকে ব্যাগ বদলাতে পারে না। */
add_action( 'wc_ajax_nr_bag', function () {
	if ( ! nr_side_bag() || ! WC()->cart || 'POST' !== ( $_SERVER['REQUEST_METHOD'] ?? '' ) || 'xmlhttprequest' !== strtolower( (string) ( $_SERVER['HTTP_X_REQUESTED_WITH'] ?? '' ) ) ) {
		wp_send_json( [ 'error' => true ], 403 );
	}
	$gone = nr_take_lines( wp_unslash( $_POST ) ); // phpcs:ignore
	WC()->cart->calculate_totals();
	add_filter( 'nr_changed', function () use ( $gone ) {
		return [ $gone, true ];
	} );
	WC_AJAX::get_refreshed_fragments();
} );

/* Modern Cart-ও পাশ থেকে একটা ব্যাগ খোলে। দুটো একসাথে খুলত, তাই থিমেরটা চালু থাকলে ওটা দেখায় না। */
add_filter( 'body_class', function ( $c ) {
	return nr_side_bag() ? array_merge( $c, [ 'nr-side' ] ) : $c;
} );
function nr_drop_moderncart() {
	if ( ! nr_side_bag() ) {
		return;
	}
	foreach ( [ wp_styles(), wp_scripts() ] as $all ) {
		foreach ( $all->queue as $h ) {
			if ( isset( $all->registered[ $h ] ) && strpos( (string) $all->registered[ $h ]->src, '/plugins/modern-cart/' ) ) {
				$all->dequeue( $h );
			}
		}
	}
}
add_action( 'wp_enqueue_scripts', 'nr_drop_moderncart', 999 );
add_action( 'wp_footer', 'nr_drop_moderncart', 19 );
