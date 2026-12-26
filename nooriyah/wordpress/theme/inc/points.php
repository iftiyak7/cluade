<?php
/**
 * পয়েন্ট: অ্যাকাউন্ট থেকে কিনলে জমে, পরে ছাড় হিসেবে কাজে লাগে। অ্যাকাউন্ট ছাড়া কেনাকাটা আগের মতোই চলে।
 * চালু করা আর সব সংখ্যা: Appearance > NOORIYAH সেটআপ > পয়েন্ট।
 *
 * পয়েন্ট জমে অর্ডার Completed হলে, পণ্যের দামের ওপর (ডেলিভারি চার্জ আর ছাড় বাদে)। অর্ডার বাতিল বা টাকা ফেরত হলে হিসাবটা নিজে থেকে ঠিক হয়।
 * কত পয়েন্ট আছে: user meta _nr_points, কবে কেন বদলেছে: _nr_points_log। অর্ডারে: _nr_points (নিয়ম), _nr_points_got, _nr_points_used।
 */
defined( 'ABSPATH' ) || exit;

/** এখনকার নিয়ম। rate: প্রতি ৳১০০-তে কত পয়েন্ট, x পয়েন্টে tk টাকা ছাড়, min: কমপক্ষে কত পয়েন্ট লাগে। */
function nr_points() {
	$n = function ( $k ) {
		return max( 1, absint( nr_opt( "pt_$k" ) ) );
	};
	$x = $n( 'x' );
	return [ 'on' => (bool) nr_opt( 'pt_on' ), 'rate' => $n( 'rate' ), 'x' => $x, 'tk' => $n( 'tk' ), 'min' => (int) ceil( $n( 'min' ) / $x ) * $x ];
}
function nr_points_of( $user ) {
	return (int) get_user_meta( $user, '_nr_points', true );
}
/** এত টাকার পণ্যে কত পয়েন্ট জমে। */
function nr_points_for( $worth, $rate = 0 ) {
	return (int) floor( max( 0, round( $worth, 2 ) ) * ( $rate ?: nr_points()['rate'] ) / 100 );
}
/** এত পয়েন্টে কত টাকা ছাড়। */
function nr_points_worth( $n ) {
	$p = nr_points();
	return intdiv( max( 0, (int) $n ), $p['x'] ) * $p['tk'];
}
/** ক্রেতা $want পয়েন্ট চাইলে এই অর্ডারে আসলে কত ব্যবহার করা যায়। না গেলে 0। */
function nr_points_fit( $want, $have, $worth ) {
	$p   = nr_points();
	$max = min( intdiv( max( 0, $have ), $p['x'] ), (int) floor( $worth / $p['tk'] ) ) * $p['x'];
	return $max < $p['min'] ? 0 : max( $p['min'], min( $max, intdiv( max( 0, $want ), $p['x'] ) * $p['x'] ) );
}
/** "২৫০ পয়েন্ট" / "250 points" */
function nr_pts( $n ) {
	return nr_t( nr_bn( $n ) . ' পয়েন্ট', number_format( $n ) . ( 1 === (int) $n ? ' point' : ' points' ) );
}
function nr_points_rule() {
	$p = nr_points();
	return nr_t( 'অ্যাকাউন্ট থেকে কিনলে প্রতি ' . nr_taka( 100 ) . ' কেনাকাটায় ' . nr_pts( $p['rate'] ) . '।', 'Buy with an account and get ' . nr_pts( $p['rate'] ) . ' for every ' . nr_taka( 100 ) . '.' );
}

/* ── জমা আর খরচ ── */
/** একবারেই যোগ-বিয়োগ হয়, তাই দুই জায়গা থেকে একসাথে অর্ডার করলেও এক পয়েন্ট দুবার খরচ হয় না। $strict হলে কম থাকলে কাটে না। */
function nr_points_add( $user, $n, $why, $order = '', $strict = false ) {
	global $wpdb;
	if ( ! $n || ! $user ) {
		return true;
	}
	add_user_meta( $user, '_nr_points', 0, true );
	$ok = $wpdb->query( $wpdb->prepare( "UPDATE {$wpdb->usermeta} SET meta_value = CAST(meta_value AS SIGNED) + %d WHERE user_id = %d AND meta_key = '_nr_points' AND ( %d = 0 OR CAST(meta_value AS SIGNED) + %d >= 0 )", $n, $user, $strict ? 1 : 0, $n ) );
	wp_cache_delete( $user, 'user_meta' );
	if ( ! $ok ) {
		return false;
	}
	add_user_meta( $user, '_nr_points_log', [ time(), (int) $n, $why, (string) $order ] );
	return true;
}
/** অর্ডারের অবস্থা দেখে যা জমার কথা আর যা কাটার কথা সেটা মেলানো। যতবারই চলুক ফল একই। */
function nr_points_settle( $id, $strict = false ) {
	// সবসময় নতুন করে পড়া: পুরো টাকা ফেরতের সময় WooCommerce এক কাজের ভেতরে আরেকটা করে, পুরনো কপি দেখলে দুবার কাটত
	$order = wc_get_order( $id );
	$rule = $order ? $order->get_meta( '_nr_points' ) : '';
	$user = $order ? $order->get_customer_id() : 0;
	if ( ! is_array( $rule ) || ! $user ) {
		return true;
	}
	$is   = $order->get_status();
	$got  = (int) $order->get_meta( '_nr_points_got' );
	$used = (int) $order->get_meta( '_nr_points_used' );
	// শেষ হয়ে যাওয়া অর্ডার ট্র্যাশে ফেললে সেটা শুধু গুছিয়ে রাখা, পয়েন্ট বদলায় না
	if ( 'trash' === $is && $got ) {
		return true;
	}
	$dead = in_array( $is, [ 'cancelled', 'failed', 'refunded', 'trash' ], true );
	$cut  = $dead ? 0 : (int) $rule['use'];
	$give = $got;
	if ( $dead ) {
		$give = 0;
	} elseif ( 'completed' === $is ) {
		$ship = (float) $order->get_shipping_total() + (float) $order->get_shipping_tax();
		$back = (float) $order->get_total_refunded() - (float) $order->get_total_shipping_refunded();
		$give = nr_points_for( (float) $order->get_total() - $ship - $back, $rule['rate'] );
	} elseif ( in_array( $is, [ 'pending', 'on-hold', 'processing' ], true ) ) {
		$give = 0;
	}
	$no = $order->get_order_number();
	if ( $cut !== $used ) {
		if ( ! nr_points_add( $user, $used - $cut, $cut > $used ? 'use' : 'back', $no, $strict ) ) {
			return false;
		}
		$order->update_meta_data( '_nr_points_used', $cut );
	}
	if ( $give !== $got ) {
		nr_points_add( $user, $give - $got, $give > $got ? 'got' : 'cut', $no );
		$order->update_meta_data( '_nr_points_got', $give );
	}
	if ( $cut !== $used || $give !== $got ) {
		$order->save_meta_data();
	}
	return true;
}
add_action( 'woocommerce_order_status_changed', function ( $id ) {
	nr_points_settle( $id );
}, 20 );
foreach ( [ 'woocommerce_order_refunded', 'woocommerce_trash_order', 'woocommerce_untrash_order' ] as $nr_hook ) {
	add_action( $nr_hook, function ( $id ) {
		nr_points_settle( $id );
	}, 20 );
}
add_action( 'woocommerce_refund_deleted', function ( $refund, $id ) {
	nr_points_settle( $id );
}, 20, 2 );

/* ── ব্যাগ আর অর্ডার ── */
/** এই ব্যাগে ছাড়ের পরে পণ্যের দাম, ডেলিভারি বাদে। */
function nr_cart_worth() {
	return (float) WC()->cart->get_cart_contents_total() + (float) WC()->cart->get_cart_contents_tax();
}
/** এই ব্যাগে এখন কত পয়েন্ট লাগানো আছে। */
function nr_points_on() {
	$want = WC()->session && is_user_logged_in() && nr_points()['on'] ? (int) WC()->session->get( 'nr_points' ) : 0;
	return $want > 0 ? nr_points_fit( $want, nr_points_of( get_current_user_id() ), nr_cart_worth() ) : 0;
}
add_action( 'woocommerce_cart_calculate_fees', function ( $cart ) {
	$n = nr_points_on();
	if ( $n ) {
		$cart->fees_api()->add_fee( [ 'id' => 'nr-points', 'name' => nr_t( 'পয়েন্টের ছাড় (' . nr_bn( $n ) . ')', "Points discount ($n)" ), 'amount' => -nr_points_worth( $n ), 'taxable' => false ] );
	}
} );
/** ব্যাগের এই পয়েন্টের ছাড়, টাকায়। ব্যাগে শেষবার যেটা হিসাব হয়েছে সেটাই। */
function nr_points_cut() {
	$fee = WC()->cart->get_fees()['nr-points'] ?? null;
	return $fee ? abs( (float) $fee->amount ) : 0;
}
add_action( 'woocommerce_checkout_update_order_review', function ( $post ) {
	parse_str( $post, $sent );
	$n = $sent['nr_points'] ?? '';
	if ( is_string( $n ) && '' !== $n ) {
		WC()->session->set( 'nr_points', absint( nr_ascii( $n ) ) );
	}
} );
add_filter( 'woocommerce_update_order_review_fragments', function ( $f ) {
	if ( nr_points()['on'] ) {
		$f['.nr-pts']  = nr_points_box();
		$f['.nr-due'] = nr_points_due();
	}
	return $f;
} );
add_action( 'woocommerce_checkout_create_order', function ( $order ) {
	$p    = nr_points();
	$user = $order->get_customer_id();
	if ( ! $p['on'] || ! $user ) {
		$order->delete_meta_data( '_nr_points' );
		return;
	}
	// দেওয়ার কথা যা ছিল পরে সেটাই দেওয়া হয়, মাঝখানে নিয়ম বদলালেও
	$order->update_meta_data( '_nr_points', [ 'rate' => $p['rate'], 'use' => nr_points_cut() ? nr_points_on() : 0 ] );
} );
add_action( 'woocommerce_checkout_order_created', function ( $order ) {
	if ( ! nr_points_settle( $order->get_id(), true ) ) {
		$order->update_status( 'cancelled' );
		WC()->session->set( 'nr_points', null );
		throw new Exception( nr_t( 'পয়েন্টগুলো এর মধ্যে অন্য অর্ডারে ব্যবহার হয়ে গেছে। হিসাবটা আরেকবার দেখে অর্ডার করুন।', 'These points were just used on another order. Please check the total and order again.' ) ); // phpcs:ignore
	}
	WC()->session->set( 'nr_points', null );
} );

/** লগইন করা ক্রেতার ঘর: কত আছে, এই অর্ডারে কত লাগানো যায়, কত জমবে। */
function nr_points_box() {
	if ( ! nr_points()['on'] || ! is_user_logged_in() ) {
		return '';
	}
	$p    = nr_points();
	$have = nr_points_of( get_current_user_id() );
	$now  = nr_points_on();
	$max  = nr_points_fit( PHP_INT_MAX, $have, nr_cart_worth() );
	$due  = nr_points_for( nr_cart_worth() - nr_points_cut() );
	$html = '';
	if ( $now ) {
		$cut  = nr_taka( nr_points_worth( $now ) );
		$html = '<p><b>' . nr_t( nr_pts( $now ) . "ে $cut ছাড় পেলেন", "$cut off with " . nr_pts( $now ) ) . '</b></p><button type="button" class="nr-pts-off" data-points="0">' . nr_t( 'বাদ দিন', 'Remove' ) . '</button>';
	} elseif ( $max ) {
		$cut  = nr_taka( nr_points_worth( $max ) );
		$html = '<p><b>' . nr_t( 'আপনার ' . nr_pts( $have ) . ' আছে', 'You have ' . nr_pts( $have ) ) . '</b></p><div class="nr-pts-use"><input type="text" inputmode="numeric" class="input-text" value="' . nr_bn( $max ) . '" aria-label="' . nr_t( 'কত পয়েন্ট ব্যবহার করবেন', 'How many points to use' ) . '" data-x="' . $p['x'] . '" data-tk="' . $p['tk'] . '" data-min="' . $p['min'] . '" data-max="' . $max . '"><button type="button" class="button" data-points>' . nr_t( "<span>$cut</span> ছাড় নিন", "Take <span>$cut</span> off" ) . '</button></div>'
			. ( $p['min'] < $max ? '<small>' . nr_t( 'কমপক্ষে ' . nr_pts( $p['min'] ) . ' ব্যবহার করতে হয়।', 'Use at least ' . nr_pts( $p['min'] ) . '.' ) . '</small>' : '' );
	} else {
		$html = '<p><b>' . nr_t( 'আপনার ' . nr_pts( $have ) . ' আছে', 'You have ' . nr_pts( $have ) ) . '</b></p>' . ( $have < $p['min'] ? '<small>' . nr_t( nr_pts( $p['min'] ) . ' হলেই ছাড় নেওয়া যাবে।', 'Reach ' . nr_pts( $p['min'] ) . ' to take a discount.' ) . '</small>' : '<small>' . nr_t( 'এই অর্ডারের দাম কম, তাই পয়েন্ট লাগানো যাচ্ছে না। পরের অর্ডারে নিন।', 'This order is too small for your points. Use them next time.' ) . '</small>' );
	}
	return '<div class="nr-pts">' . nr_icon( 'gift' ) . '<div>' . $html . ( $due ? '<small>' . nr_t( 'এই অর্ডারে ' . nr_pts( $due ) . ' জমবে।', 'This order earns ' . nr_pts( $due ) . '.' ) . '</small>' : '' ) . '<input type="hidden" name="nr_points" value=""></div></div>';
}
/** অতিথির ঘরের সংখ্যাটা, ব্যাগ বদলালে শুধু এটুকু বদলায় যাতে লেখা পাসওয়ার্ড মুছে না যায়। */
function nr_points_due() {
	$n = nr_points_for( nr_cart_worth() );
	return '<b class="nr-due">' . ( $n ? nr_t( 'অ্যাকাউন্ট খুলে ' . nr_pts( $n ) . ' নিন', 'Open an account and get ' . nr_pts( $n ) ) : nr_t( 'অ্যাকাউন্ট খুলে পয়েন্ট জমান', 'Open an account and collect points' ) ) . '</b>';
}
add_action( 'woocommerce_checkout_before_customer_details', function () {
	// ব্যাগের পেজ থেকেই অর্ডার হলে ঘরটা পণ্যের নিচে থাকে (onepage.php)
	echo nr_ordering() ? '' : nr_points_box(); // phpcs:ignore
}, 6 );
add_action( 'woocommerce_after_checkout_billing_form', function () {
	if ( is_user_logged_in() || ! nr_points()['on'] ) {
		return;
	}
	echo '<div class="nr-join"><label class="nr-join-tick"><input type="checkbox" name="nr_join" value="1"><span>' . nr_points_due() . '<small>' . nr_t( 'ইচ্ছা হলে। না চাইলেও অর্ডার হবে।', 'Only if you want. You can order without it.' ) . '</small></span></label>' // phpcs:ignore
		. '<div class="nr-join-more"><label for="nr_pass">' . nr_t( 'একটা পাসওয়ার্ড দিন', 'Choose a password' ) . '</label><input type="password" class="input-text" id="nr_pass" name="nr_pass" autocomplete="new-password"><small>' . nr_t( 'কমপক্ষে ' . nr_bn( NR_PASS_MIN ) . ' অক্ষর। পরে উপরের মোবাইল নম্বর আর এই পাসওয়ার্ড দিয়ে ঢুকবেন। আগের অ্যাকাউন্ট থাকলে সেটার পাসওয়ার্ড দিন।', 'At least ' . NR_PASS_MIN . ' characters. Log in later with the mobile number above and this password. Already have an account? Use its password.' ) . '</small></div>' // phpcs:ignore
		. '<a href="' . esc_url( nr_account_url( 'order' ) ) . '">' . nr_t( 'জমানো পয়েন্ট আছে? লগইন করুন', 'Have points already? Log in' ) . '</a></div>';
} );
add_action( 'woocommerce_thankyou', function ( $id ) {
	$order = wc_get_order( $id );
	$rule  = $order ? $order->get_meta( '_nr_points' ) : '';
	if ( ! is_array( $rule ) || $order->has_status( [ 'failed', 'cancelled' ] ) || (int) $order->get_customer_id() !== get_current_user_id() ) {
		return;
	}
	$n = nr_points_for( (float) $order->get_total() - (float) $order->get_shipping_total() - (float) $order->get_shipping_tax(), $rule['rate'] );
	if ( $n ) {
		echo '<p class="nr-pts-note">' . nr_icon( 'gift' ) . '<span>' . nr_t( 'পণ্য হাতে পাওয়ার পর এই অর্ডারের ' . nr_pts( $n ) . ' জমা হবে।', nr_pts( $n ) . ' will be added after you receive this order.' ) . ' <a href="' . esc_url( nr_account_url() ) . '">' . nr_t( 'আমার পয়েন্ট', 'My points' ) . '</a></span></p>'; // phpcs:ignore
	}
}, 6 );

/* ── ক্রেতার অ্যাকাউন্ট ── */
add_action( 'woocommerce_account_content', function () {
	$p    = nr_points();
	$user = get_current_user_id();
	$have = nr_points_of( $user );
	if ( is_wc_endpoint_url() || ( ! $p['on'] && ! $have ) ) {
		return;
	}
	$log  = array_slice( array_reverse( get_user_meta( $user, '_nr_points_log' ) ), 0, 8 );
	$says = [ 'got' => nr_t( 'অর্ডার %s থেকে জমা', 'From order %s' ), 'use' => nr_t( 'অর্ডার %s-এ ছাড়', 'Used on order %s' ), 'back' => nr_t( 'অর্ডার %s বাতিল, ফেরত', 'Order %s cancelled, returned' ), 'cut' => nr_t( 'অর্ডার %s ফেরত, বাদ', 'Order %s returned, removed' ), 'shop' => nr_t( 'দোকান থেকে', 'By the shop' ) ];
	$rows = '';
	foreach ( $log as $x ) {
		$rows .= '<li><span>' . esc_html( str_replace( '%s', nr_t( nr_digits( $x[3] ), $x[3] ), $says[ $x[2] ] ?? '' ) ) . '<small>' . esc_html( nr_t( nr_digits( wp_date( 'd/m/Y', $x[0] ) ), wp_date( 'j M Y', $x[0] ) ) ) . '</small></span><b' . ( $x[1] < 0 ? '' : ' class="up"' ) . '>' . ( $x[1] < 0 ? '−' : '+' ) . nr_bn( abs( $x[1] ) ) . '</b></li>';
	}
	$left = $p['min'] - $have;
	echo '<section class="nr-pts-card" aria-labelledby="pts-h"><h2 id="pts-h">' . nr_t( 'আমার পয়েন্ট', 'My points' ) . '</h2><p class="nr-pts-sum"><b>' . nr_bn( $have ) . '</b><span>' // phpcs:ignore
		. ( $left > 0 ? nr_t( 'আর ' . nr_pts( $left ) . ' হলেই ছাড় নিতে পারবেন', nr_pts( $left ) . ' more to take a discount' ) : nr_t( 'পরের অর্ডারে ' . nr_taka( nr_points_worth( $have ) ) . ' পর্যন্ত ছাড়', 'Up to ' . nr_taka( nr_points_worth( $have ) ) . ' off your next order' ) ) . '</span></p>' // phpcs:ignore
		. '<div class="nr-pts-way" aria-hidden="true"><i style="width:' . min( 100, max( 0, round( $have / $p['min'] * 100 ) ) ) . '%"></i></div>'
		. '<ul class="nr-pts-how"><li>' . nr_points_rule() . '</li><li>' . nr_t( nr_pts( $p['x'] ) . ' = ' . nr_taka( $p['tk'] ) . ' ছাড়। কমপক্ষে ' . nr_pts( $p['min'] ) . ' হলে ব্যবহার করা যায়।', nr_pts( $p['x'] ) . ' = ' . nr_taka( $p['tk'] ) . ' off. You can use them from ' . nr_pts( $p['min'] ) . '.' ) . '</li><li>' . nr_t( 'পণ্য হাতে পাওয়ার পর পয়েন্ট জমা হয়।', 'Points are added after you receive the order.' ) . '</li></ul>' // phpcs:ignore
		. ( $rows ? "<ul class=\"nr-pts-log\">$rows</ul>" : '' ) . '</section>'; // phpcs:ignore
}, 5 );
/** মেনুর লিংক। */
function nr_points_link( $icon ) {
	return nr_points()['on'] ? '<li><a href="' . esc_url( nr_account_url() ) . '">' . ( is_user_logged_in() ? nr_t( 'আমার পয়েন্ট: ' . nr_bn( nr_points_of( get_current_user_id() ) ), 'My points: ' . number_format( nr_points_of( get_current_user_id() ) ) ) : nr_t( 'আমার অ্যাকাউন্ট আর পয়েন্ট', 'My account and points' ) ) . $icon . '</a></li>' : '';
}

/* ── দোকানদারের জন্য ── */
add_action( 'woocommerce_admin_order_data_after_billing_address', function ( $order ) {
	$rule = $order->get_meta( '_nr_points' );
	if ( ! is_array( $rule ) ) {
		return;
	}
	$got = (int) $order->get_meta( '_nr_points_got' );
	echo '<p><strong>পয়েন্ট</strong> ' . ( $rule['use'] ? (int) $rule['use'] . ' পয়েন্ট ব্যবহার করেছেন। ' : '' ) . ( $got ? $got . ' পয়েন্ট জমা হয়েছে।' : ( $order->has_status( [ 'cancelled', 'refunded', 'failed' ] ) ? 'এই অর্ডারে পয়েন্ট নেই।' : 'Completed করলে ক্রেতার পয়েন্ট জমা হবে।' ) ) . '</p>';
} );
add_filter( 'manage_users_columns', function ( $c ) {
	return nr_points()['on'] ? $c + [ 'nr_points' => 'পয়েন্ট' ] : $c;
} );
add_filter( 'manage_users_custom_column', function ( $html, $col, $id ) {
	return 'nr_points' === $col ? (string) nr_points_of( $id ) : $html;
}, 10, 3 );
foreach ( [ 'show_user_profile', 'edit_user_profile' ] as $nr_hook ) {
	add_action( $nr_hook, function ( $u ) {
		if ( current_user_can( 'manage_woocommerce' ) && ( nr_points()['on'] || nr_points_of( $u->ID ) ) ) {
			echo '<h2>NOORIYAH পয়েন্ট</h2><table class="form-table"><tr><th><label for="nr_points_now">পয়েন্ট</label></th><td><input type="number" step="1" id="nr_points_now" name="nr_points_now" value="' . (int) nr_points_of( $u->ID ) . '" class="small-text" style="width:110px"><input type="hidden" name="nr_points_was" value="' . (int) nr_points_of( $u->ID ) . '"><p class="description">নিজে বাড়াতে বা কমাতে চাইলে সংখ্যাটা বদলে সেভ করুন। ক্রেতা হিসাবে "দোকান থেকে" লেখা দেখবেন।</p></td></tr></table>';
		}
	} );
}
foreach ( [ 'personal_options_update', 'edit_user_profile_update' ] as $nr_hook ) {
	add_action( $nr_hook, function ( $id ) {
		// phpcs:disable WordPress.Security -- nonce আর অনুমতি WordPress আগেই দেখে নেয়
		if ( current_user_can( 'manage_woocommerce' ) && current_user_can( 'edit_user', $id ) && is_numeric( $_POST['nr_points_now'] ?? '' ) && is_numeric( $_POST['nr_points_was'] ?? '' ) ) {
			// পেজটা খোলা থাকতে থাকতে ক্রেতা কিছু জমালে বা খরচ করলে সেটা যেন মুছে না যায়, তাই শুধু বদলটুকু
			nr_points_add( $id, (int) $_POST['nr_points_now'] - (int) $_POST['nr_points_was'], 'shop' );
		}
		// phpcs:enable
	} );
}
/** সেটআপ পেজের সারি। */
function nr_points_row() {
	global $wpdb;
	$p    = nr_points();
	$num  = function ( $k ) {
		return ' <input type="text" inputmode="numeric" name="pt_' . $k . '" value="' . esc_attr( nr_opt( "pt_$k" ) ) . '" style="width:70px"> ';
	};
	$line = function ( $html ) {
		return '<label style="display:block;margin:8px 0">' . $html . '</label>';
	};
	$all  = $wpdb->get_row( "SELECT COUNT(*) n, SUM(CAST(meta_value AS SIGNED)) s FROM {$wpdb->usermeta} WHERE meta_key = '_nr_points' AND CAST(meta_value AS SIGNED) > 0" );
	$eg   = nr_points_for( 1000 );
	echo '<tr id="points"><td><b style="color:' . ( $p['on'] ? '#09784e">ঠিক আছে' : '#475569">জেনে রাখুন' ) . '</b></td><td><b>পয়েন্ট</b><br>' . ( $p['on'] ? 'চালু। ' : 'বন্ধ। চালু করলে ' ) . 'অ্যাকাউন্ট থেকে কিনলে পয়েন্ট জমে, পরের অর্ডারে সেটা দিয়ে ছাড় নেওয়া যায়। অ্যাকাউন্ট ছাড়াও আগের মতোই কেনা যায়। অ্যাকাউন্ট খুলতে শুধু মোবাইল নম্বর আর পাসওয়ার্ড লাগে।'
		. '<form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '">' . wp_nonce_field( 'nooriyah', '_wpnonce', true, false ) . '<input type="hidden" name="action" value="nooriyah">' // phpcs:ignore
		. $line( 'প্রতি ৳১০০ কেনাকাটায়' . $num( 'rate' ) . 'পয়েন্ট' ) . $line( $num( 'x' ) . 'পয়েন্টে ৳' . $num( 'tk' ) . 'ছাড়' ) . $line( 'কমপক্ষে' . $num( 'min' ) . 'পয়েন্ট হলে ব্যবহার করা যাবে' ) // phpcs:ignore
		. '<p><small>এই হিসাবে ৳১,০০০ কিনলে ' . nr_bn( $eg ) . ' পয়েন্ট জমে, যার দাম ৳' . nr_bn( round( $eg / $p['x'] * $p['tk'], 2 ) ) . '। পয়েন্ট জমা হয় অর্ডার Completed করলে, ডেলিভারি চার্জ বাদে পণ্যের দামের ওপর। বাতিল হলে ব্যবহার করা পয়েন্ট ফেরত যায়।' // phpcs:ignore
		. ( $all && $all->n ? ' এখন ' . nr_bn( $all->n ) . ' জন ক্রেতার কাছে মোট ' . nr_bn( $all->s ) . ' পয়েন্ট আছে। একজনেরটা বদলাতে Users থেকে তাকে খুলুন।' : '' ) . '</small></p>' // phpcs:ignore
		. '<button class="button button-primary" name="do" value="points">' . ( $p['on'] ? 'সেভ করুন' : 'চালু করুন' ) . '</button>' . ( $p['on'] ? ' <button class="button" name="do" value="unpoints">বন্ধ করুন</button>' : '' ) . '</form></td></tr>';
}
function nr_points_save( $sent ) {
	$v = [];
	foreach ( [ 'rate', 'x', 'tk', 'min' ] as $k ) {
		$v[ $k ] = absint( nr_ascii( sanitize_text_field( wp_unslash( $sent[ "pt_$k" ] ?? '' ) ) ) );
		if ( ! $v[ $k ] ) {
			return 'পয়েন্টের চারটা ঘরেই ১ বা তার বেশি সংখ্যা লিখুন।';
		}
	}
	// ভুল করে একটা শূন্য বেশি বসলে দোকানের বড় ক্ষতি হতে পারে
	if ( $v['rate'] / $v['x'] * $v['tk'] > 50 ) {
		return 'এই হিসাবে ৳১০০ কেনাকাটায় ৳' . nr_bn( round( $v['rate'] / $v['x'] * $v['tk'] ) ) . ' ফেরত যাবে। সংখ্যাগুলো আরেকবার দেখুন।';
	}
	foreach ( $v + [ 'on' => true ] as $k => $x ) {
		set_theme_mod( "nr_pt_$k", $x );
	}
	return '';
}
