<?php
/**
 * কত টাকার কেনাকাটায় ডেলিভারি ফ্রি: যশোর শহরে এক সীমা, সারা দেশে আরেক সীমা।
 * সীমা পার হলে অর্ডারের আসল চার্জও শূন্য হয়, আর "আর কত বাকি" সেটা একটা পথের ছবিতে দেখায়।
 * চালু করা আর টাকার অঙ্ক: Appearance > NOORIYAH সেটআপ। বন্ধ থাকলে চার্জ WooCommerce-এ যেমন আছে তেমনই।
 */
defined( 'ABSPATH' ) || exit;

/** WooCommerce-এর ডেলিভারির তালিকায় কোনগুলো যশোর শহরের। নাম দেখে চেনা, কারণ দোকানে ক্রেতা নিজেই এলাকা বেছে নেন। */
function nr_town() {
	static $got = null;
	if ( null !== $got ) {
		return $got;
	}
	$ver  = NR_VER . WC_Cache_Helper::get_transient_version( 'shipping' );
	$kept = get_option( 'nooriyah_town' );
	if ( is_array( $kept ) && $ver === $kept['ver'] ) {
		return $got = $kept;
	}
	$got = [ 'ver' => $ver, 'ids' => [], 'names' => [], 'cost' => 0 ];
	foreach ( array_merge( [ 0 ], wp_list_pluck( WC_Shipping_Zones::get_zones(), 'zone_id' ) ) as $id ) {
		$zone = new WC_Shipping_Zone( $id );
		foreach ( $zone->get_shipping_methods( true ) as $m ) {
			$name = (string) $m->title;
			if ( nr_is_pickup( $m->id, $name ) || preg_match( '/outside|out of|except|বাইরে|ছাড়া/iu', $name ) || ! preg_match( '/jash?ore|jessore|যশোর/iu', $name . ' ' . ( $id ? $zone->get_zone_name() : '' ) ) ) {
				continue;
			}
			$got['ids'][]   = (int) $m->instance_id;
			$got['names'][] = $name;
			$cost           = trim( (string) ( $m->cost ?? '' ) );
			$got['cost']    = max( $got['cost'], is_numeric( $cost ) ? (float) $cost : ( '' === $cost ? 0 : 1 ) );
		}
	}
	update_option( 'nooriyah_town', $got );
	return $got;
}
function nr_is_pickup( $method, $name ) {
	return in_array( $method, [ 'local_pickup', 'pickup_location' ], true ) || preg_match( '/pick\s*-?\s*up|নিজে নে|দোকান থেকে/iu', $name );
}

/** এখনকার নিয়ম। in: যশোরে ফ্রি কত টাকায় (শুরু থেকেই ফ্রি হলে 0), fee: তার কমে যশোরের চার্জ, out: সারা দেশে ফ্রি কত টাকায়। */
function nr_free() {
	static $f = null;
	if ( null === $f || is_customize_preview() ) {
		$on   = (bool) nr_opt( 'free_on' );
		$out  = $on ? absint( nr_opt( 'free_out' ) ) : 0;
		$fee  = $on && nr_town()['ids'] ? (float) nr_opt( 'free_fee' ) : 0;
		$paid = $on && ( $fee > 0 || nr_town()['cost'] > 0 );
		$in   = $paid ? absint( nr_opt( 'free_in' ) ) : 0;
		$f    = [ 'in' => $out && $in >= $out ? 0 : $in, 'fee' => $fee, 'out' => $out ];
		$f['on'] = $f['in'] || $f['out'];
	}
	return $f;
}

add_filter( 'woocommerce_package_rates', function ( $rates, $package ) {
	$f = nr_free();
	if ( ! $f['on'] ) {
		return $rates;
	}
	// পথের ছবিতে যে যোগফল দেখায় ঠিক সেটাই: কুপন বাদ দেওয়ার আগের পণ্যের দাম
	$worth = round( (float) ( $package['cart_subtotal'] ?? array_sum( array_column( $package['contents'] ?? [], 'line_subtotal' ) ) ) );
	foreach ( $rates as $r ) {
		if ( nr_is_pickup( $r->get_method_id(), $r->get_label() ) ) {
			continue;
		}
		$town = in_array( (int) $r->get_instance_id(), nr_town()['ids'], true );
		if ( ( $f['out'] && $worth >= $f['out'] ) || ( $town && $f['in'] && $worth >= $f['in'] ) ) {
			$r->set_cost( 0 );
			$r->set_taxes( [] );
		} elseif ( $town && $f['in'] && $f['fee'] > 0 ) {
			$r->set_cost( $f['fee'] );
			$r->set_label( trim( preg_replace( '/\s*\(\s*(?:free|ফ্রি)\s*\)/iu', '', $r->get_label() ) ) );
		}
	}
	return $rates;
}, 100, 2 );

/** পেজের লেখায় চার্জ: নিয়ম চালু থাকলে সীমাটাও বলে, নইলে "ফ্রি" লেখা থাকত অথচ কম কিনলে টাকা লাগত। */
function nr_free_words( $k, $plain ) {
	$f = nr_free();
	if ( 'charge_in' === $k && $f['in'] ) {
		return nr_taka( $f['in'] ) . ' কিনলেই ফ্রি';
	}
	return 'charge_out' === $k && $f['out'] ? $plain . ', ' . nr_taka( $f['out'] ) . ' কিনলে ফ্রি' : $plain;
}
/** এত টাকার জিনিস নিলে এখন চার্জ কত। সীমাগুলো পাশের পথের ছবিতে থাকে, তাই এখানে শুধু চার্জ। */
function nr_charge_now( $worth ) {
	$f = nr_free();
	if ( ! $f['on'] ) {
		return nr_charge_line();
	}
	if ( $f['out'] && $worth >= $f['out'] ) {
		return 'সারা দেশে ফ্রি';
	}
	$town = $f['fee'] > 0 ? $f['fee'] : nr_town()['cost'];
	return 'যশোর শহরে ' . ( $f['in'] && $worth < $f['in'] && $town > 1 ? nr_taka( $town ) : ( $f['in'] ? 'ফ্রি' : nr_charge( 'charge_in' ) ) ) . ', সারা দেশে ' . nr_charge( 'charge_out', false );
}

/** পথটা: ব্যাগ ভরলে গাড়ি এগোয়, সীমায় পৌঁছালে সেখানকার ঘর সবুজ হয়। হিসাব script করে, এখানে শুরুর অবস্থা। $one: পণ্যের পেজ। */
function nr_road( $one = false ) {
	$f     = nr_free();
	$stops = array_filter( [ [ $f['in'], 'যশোর শহরে', 'in Jashore town', 'Jashore' ], [ $f['out'], 'সারা দেশে', 'all over Bangladesh', 'Nationwide' ] ], function ( $x ) {
		return $x[0];
	} );
	if ( ! $stops ) {
		return '';
	}
	$stops = array_values( $stops );
	$html  = '';
	$text  = [];
	foreach ( $stops as $i => $x ) {
		$text[] = nr_taka( $x[0] ) . ' কিনলে ' . $x[1];
		$html  .= '<li style="--at:' . ( 1 === count( $stops ) || $i ? 1 : 0.36 ) . '" data-at="' . (int) $x[0] . '" data-to="' . ( nr_en() ? $x[2] : $x[1] ) . '"><i>' . nr_icon( 'check' ) . '</i><span>' . ( nr_en() ? $x[3] : $x[1] ) . ' <b>' . nr_taka( $x[0] ) . '</b></span></li>';
	}
	return '<div class="road" data-road' . ( $one ? ' data-one' : '' ) . '><p>' . implode( ', ', $text ) . ' ডেলিভারি ফ্রি</p>'
		. '<div class="road-way" aria-hidden="true"><span class="road-line"><i></i></span><ul>' . $html . '</ul><span class="road-run"><span>' . nr_icon( 'truck' ) . '</span></span></div></div>';
}
add_action( 'woocommerce_before_cart_totals', function () {
	echo nr_road(); // phpcs:ignore
} );

/** সেটআপ পেজ থেকে সেভ। ভুল হলে কী ভুল সেটা ফেরত দেয়। */
function nr_free_save( $sent ) {
	$num = function ( $k ) use ( $sent ) {
		return absint( nr_ascii( sanitize_text_field( wp_unslash( $sent[ $k ] ?? '' ) ) ) );
	};
	list( $in, $fee, $out ) = [ $num( 'free_in' ), $num( 'free_fee' ), $num( 'free_out' ) ];
	if ( ! $out && ! $in ) {
		return 'কত টাকায় ফ্রি হবে সেটা লিখুন।';
	}
	if ( $out && $in >= $out ) {
		return 'সারা দেশের অঙ্কটা যশোর শহরের চেয়ে বেশি হতে হবে।';
	}
	if ( ! $out && ! $fee && ! nr_town()['cost'] ) {
		return 'যশোর শহরে ডেলিভারি এখন সবসময়ই ফ্রি। সীমা দিতে চাইলে তার কম কিনলে কত চার্জ সেটাও লিখুন।';
	}
	foreach ( [ 'free_on' => true, 'free_in' => $in, 'free_fee' => $fee ?: '', 'free_out' => $out ] as $k => $v ) {
		set_theme_mod( "nr_$k", $v );
	}
	return '';
}
