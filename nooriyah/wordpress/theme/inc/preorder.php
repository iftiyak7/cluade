<?php
/**
 * প্রি-অর্ডার: পণ্যে টিক আর তারিখ দিলে স্টক শূন্য থাকলেও অর্ডার নেওয়া যায়।
 * তারিখ এসে গেলে নিজে থেকেই সাধারণ বিক্রিতে ফেরে। অর্ডার, দাম আর স্টকের হিসাব WooCommerce-এরই।
 */
defined( 'ABSPATH' ) || exit;

/** প্রি-অর্ডার না চললে null। চললে কবে থেকে পাঠানো (Y-m-d), তারিখ ঠিক না থাকলে ''। */
function nr_pre( $product ) {
	if ( ! $product instanceof WC_Product ) {
		return null;
	}
	$id = $product->is_type( 'variation' ) ? $product->get_parent_id() : $product->get_id();
	if ( 'yes' !== get_post_meta( $id, '_nooriyah_pre', true ) ) {
		return null;
	}
	$date = (string) get_post_meta( $id, '_nooriyah_pre_date', true );
	return '' === $date || $date > current_time( 'Y-m-d' ) ? $date : null;
}

/** ২০২৭-০১-১৫ থেকে "১৫ জানুয়ারি ২০২৭" */
function nr_pre_day( $date, $en = null ) {
	list( $y, $m, $d ) = array_map( 'intval', explode( '-', $date ) );
	if ( $en ?? nr_en() ) {
		return "$d " . [ 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December' ][ $m - 1 ] . " $y";
	}
	$bangla = [ 'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর' ];
	return strtr( "$d {$bangla[ $m - 1 ]} $y", [ '0' => '০', '1' => '১', '2' => '২', '3' => '৩', '4' => '৪', '5' => '৫', '6' => '৬', '7' => '৭', '8' => '৮', '9' => '৯' ] );
}
function nr_pre_when( $date, $en = null ) {
	$en = $en ?? nr_en();
	if ( ! $date ) {
		return $en ? 'ships as soon as it arrives' : 'পণ্য এলেই পাঠাব';
	}
	return $en ? 'ships from ' . nr_pre_day( $date, true ) : nr_pre_day( $date, false ) . ' থেকে পাঠাব';
}

/* ── স্টক শূন্য থাকলেও কেনা যায়। admin-এ আসল স্টকটাই দেখায়। ── */
function nr_pre_sells( $yes, $product ) {
	return $yes || ( ( ! is_admin() || wp_doing_ajax() ) && null !== nr_pre( $product ) );
}
add_filter( 'woocommerce_product_is_in_stock', 'nr_pre_sells', 20, 2 );
add_filter( 'woocommerce_product_backorders_allowed', function ( $yes, $id, $product ) {
	return nr_pre_sells( $yes, $product );
}, 20, 3 );

/* ── পণ্যের পেজ ── */
function nr_pre_button( $text, $product ) {
	return nr_front() && null !== nr_pre( $product ) ? nr_t( 'প্রি-অর্ডার করুন', 'Pre-order now' ) : $text;
}
add_filter( 'woocommerce_product_single_add_to_cart_text', 'nr_pre_button', 30, 2 );
add_filter( 'woocommerce_product_add_to_cart_text', function ( $text, $product ) {
	return $product->is_type( 'simple' ) ? nr_pre_button( $text, $product ) : $text;
}, 30, 2 );
function nr_pre_line( $product ) {
	$date = nr_pre( $product );
	if ( null === $date ) {
		return '';
	}
	$text = $date ? nr_t( nr_pre_when( $date ) . '।', ucfirst( nr_pre_when( $date ) ) . '.' ) : nr_t( 'পণ্য এলেই পাঠাব, তারিখ ফোনে জানাব।', 'Ships as soon as it arrives. We will call you with the date.' );
	return '<p class="pre-line"><span class="badge-pre">' . nr_t( 'প্রি-অর্ডার', 'Pre-order' ) . '</span> ' . esc_html( $text ) . '</p>';
}
// Google-কে জানানো যে এটা প্রি-অর্ডার
add_filter( 'woocommerce_structured_data_product_offer', function ( $offer, $product ) {
	$date = nr_pre( $product );
	if ( null !== $date ) {
		$offer['availability'] = 'https://schema.org/PreOrder';
		if ( $date ) {
			$offer['availabilityStarts'] = $date;
		}
	}
	return $offer;
}, 20, 2 );

/* ── ব্যাগ, চেকআউট আর অর্ডার ── */
function nr_pre_tag( $html, $line ) {
	$date = nr_pre( $line['data'] ?? null );
	return null === $date ? $html : $html . '<span class="pre-tag">' . nr_t( 'প্রি-অর্ডার', 'Pre-order' ) . ', ' . esc_html( nr_pre_when( $date ) ) . '</span>';
}
// চেকআউটে নামের পরে "× ১" আসে, তাই সেখানে তার পরে বসে
add_filter( 'woocommerce_cart_item_name', function ( $html, $line ) {
	return is_checkout() ? $html : nr_pre_tag( $html, $line );
}, 30, 2 );
add_filter( 'woocommerce_checkout_cart_item_quantity', 'nr_pre_tag', 30, 2 );
// অর্ডারে তারিখটা লেখা থাকে, পরে পণ্যে বদলালেও এই অর্ডারের কথা বদলায় না
add_action( 'woocommerce_checkout_create_order_line_item', function ( $item, $key, $line ) {
	$date = nr_pre( $line['data'] ?? null );
	if ( null !== $date ) {
		$item->add_meta_data( 'প্রি-অর্ডার', nr_pre_when( $date, false ), true );
		$item->add_meta_data( '_nr_pre', $date ?: 'yes', true );
	}
}, 20, 3 );
add_filter( 'woocommerce_hidden_order_itemmeta', function ( $keys ) {
	$keys[] = '_nr_pre';
	return $keys;
} );
/** এই অর্ডারে প্রি-অর্ডার আছে? না থাকলে null, থাকলে সবচেয়ে পরের তারিখ বা ''। */
function nr_order_pre( $order ) {
	$dates = [];
	foreach ( $order->get_items() as $item ) {
		$d = $item->get_meta( '_nr_pre' );
		if ( $d ) {
			$dates[] = 'yes' === $d ? '' : $d;
		}
	}
	return $dates ? max( $dates ) : null;
}
add_filter( 'woocommerce_order_item_display_meta_key', function ( $name, $meta ) {
	return 'প্রি-অর্ডার' === $meta->key && nr_front() ? nr_t( $name, 'Pre-order' ) : $name;
}, 20, 2 );
add_filter( 'woocommerce_order_item_display_meta_value', function ( $value, $meta, $item ) {
	if ( 'প্রি-অর্ডার' !== $meta->key || ! nr_front() || ! nr_en() ) {
		return $value;
	}
	$d = $item->get_meta( '_nr_pre' );
	return nr_pre_when( 'yes' === $d ? '' : $d, true );
}, 20, 3 );

/* ── admin: পণ্যের ঘর আর অর্ডারের তালিকা ── */
function nr_pre_fields( $id ) {
	$date = (string) get_post_meta( $id, '_nooriyah_pre_date', true );
	$on   = 'yes' === get_post_meta( $id, '_nooriyah_pre', true );
	echo '<div class="options_group">';
	woocommerce_wp_checkbox( [ 'id' => '_nooriyah_pre', 'label' => 'প্রি-অর্ডার', 'description' => 'চালু। স্টক শূন্য থাকলেও অর্ডার নেবে, বোতামে "প্রি-অর্ডার করুন" লেখা থাকবে।' ] );
	woocommerce_wp_text_input( [ 'id' => '_nooriyah_pre_date', 'type' => 'date', 'label' => 'কবে থেকে পাঠাবেন', 'description' => $on && $date && $date <= current_time( 'Y-m-d' ) ? '<b style="color:#b32d2e">এই তারিখ এসে গেছে, তাই প্রি-অর্ডার এখন বন্ধ।</b> আরও চালাতে চাইলে নতুন তারিখ দিন।' : 'এই দিন থেকে প্রি-অর্ডার নিজে বন্ধ হয়ে সাধারণ বিক্রি শুরু হয়, তার আগে স্টক বসিয়ে দিন। তারিখ না জানলে খালি রাখুন।' ] );
	echo '</div>';
}
function nr_pre_save( $p ) {
	// phpcs:disable WordPress.Security.NonceVerification
	if ( ! isset( $_POST['_nooriyah_pre_date'] ) ) {
		return;
	}
	$date = sanitize_text_field( wp_unslash( $_POST['_nooriyah_pre_date'] ) );
	$date = preg_match( '/^(\d{4})-(\d{2})-(\d{2})$/', $date, $m ) && checkdate( (int) $m[2], (int) $m[3], (int) $m[1] ) ? $date : '';
	empty( $_POST['_nooriyah_pre'] ) ? $p->delete_meta_data( '_nooriyah_pre' ) : $p->update_meta_data( '_nooriyah_pre', 'yes' );
	$date ? $p->update_meta_data( '_nooriyah_pre_date', $date ) : $p->delete_meta_data( '_nooriyah_pre_date' );
	// phpcs:enable
}
/** Orders তালিকায় একটা কলাম: কোনটা প্রি-অর্ডার, কোন bKash মেলানো বাকি। */
function nr_order_column( $cols ) {
	$out = [];
	foreach ( $cols as $k => $v ) {
		$out[ $k ] = $v;
		if ( 'order_status' === $k ) {
			$out['nr_marks'] = 'প্রি-অর্ডার, bKash, ট্র্যাকিং';
		}
	}
	return $out + [ 'nr_marks' => 'প্রি-অর্ডার, bKash, ট্র্যাকিং' ];
}
function nr_order_marks( $col, $order ) {
	$order = 'nr_marks' === $col ? wc_get_order( $order ) : null;
	if ( ! $order ) {
		return;
	}
	$out  = [];
	$date = nr_order_pre( $order );
	if ( null !== $date ) {
		$out[] = '<b>প্রি-অর্ডার</b> ' . esc_html( $date ? nr_pre_day( $date, false ) : 'তারিখ ছাড়া' );
	}
	if ( 'nooriyah_bkash' === $order->get_payment_method() ) {
		$out[] = 'bKash <code>' . esc_html( $order->get_transaction_id() ) . '</code>' . ( $order->has_status( 'on-hold' ) ? '<br><span style="color:#b45309">মিলিয়ে দেখা বাকি</span>' : '' );
	}
	$step = nr_step( $order );
	if ( in_array( $step, [ 'sure', 'sent' ], true ) && $order->has_status( 'processing' ) ) {
		$out[] = '<span style="color:#09784e">' . esc_html( nr_step_names()[ $step ] ) . '</span>';
	}
	echo implode( '<br>', $out ); // phpcs:ignore
}
if ( is_admin() ) {
	foreach ( [ 'manage_woocommerce_page_wc-orders_columns', 'manage_edit-shop_order_columns' ] as $nr_hook ) {
		add_filter( $nr_hook, 'nr_order_column', 20 );
	}
	add_action( 'manage_woocommerce_page_wc-orders_custom_column', 'nr_order_marks', 20, 2 );
	add_action( 'manage_shop_order_posts_custom_column', 'nr_order_marks', 20, 2 );
}
