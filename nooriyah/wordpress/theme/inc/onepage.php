<?php
/**
 * ব্যাগের পেজ থেকেই অর্ডার।
 * দেখতে আগের ব্যাগের পেজটাই, শুধু পণ্যের নিচে নাম, মোবাইল আর ঠিকানার ঘর থাকে, আর "অর্ডার করুন" চাপলেই অর্ডার হয়।
 * ভেতরে এটা WooCommerce-এর চেকআউট পেজ, তাই পেমেন্ট, Pixel আর কুরিয়ারের প্লাগইন আগের মতোই চলে।
 * হিসাব, স্টক আর অর্ডার আগের মতো পুরোটাই WooCommerce-এর। বন্ধ করলে (Customize > NOORIYAH) আলাদা ব্যাগের পেজ ফিরে আসে।
 */
defined( 'ABSPATH' ) || exit;

function nr_one_page() {
	static $on = null;
	if ( null === $on ) {
		$page  = get_post( wc_get_page_id( 'checkout' ) );
		$login = 'no' === get_option( 'woocommerce_enable_guest_checkout' ) && 'no' === get_option( 'woocommerce_enable_signup_and_login_from_checkout' ) && ! is_user_logged_in();
		// Block-এর চেকআউটে বা লগইন ছাড়া অর্ডার বন্ধ থাকলে পরিমাণ বদলানোর জায়গা থাকে না, তখন ব্যাগের পেজই চলে
		$on = nr_opt( 'one_page' ) && $page && 'publish' === $page->post_status && wc_get_page_id( 'cart' ) !== $page->ID && ! has_block( 'woocommerce/checkout', $page ) && ! $login;
	}
	return $on;
}
/** এখন কি সেই অর্ডারের পেজে? CartFlows-এর মতো আলাদা চেকআউটে বা টাকা দেওয়া/ধন্যবাদের পাতায় না। */
function nr_ordering() {
	return nr_one_page() && is_page( wc_get_page_id( 'checkout' ) ) && ! is_wc_endpoint_url();
}

add_action( 'template_redirect', function () {
	// ব্যাগের পেজে পরিমাণ বদলালে WooCommerce-এর script পেছন থেকে পেজটা আনে, তখন অন্য পেজে পাঠালে ব্যাগ ফাঁকা দেখাত
	if ( ! nr_one_page() || ! WC()->cart || is_customize_preview() || 'xmlhttprequest' === strtolower( $_SERVER['HTTP_X_REQUESTED_WITH'] ?? '' ) || nr_in_builder() ) {
		return;
	}
	$empty = WC()->cart->is_empty();
	if ( ! $empty && is_page( wc_get_page_id( 'cart' ) ) ) {
		// স্টক শেষ হওয়ার মতো সমস্যা থাকলে ক্রেতা ব্যাগের পেজেই থাকেন, নইলে দুই পেজের মধ্যে ঘুরতে থাকতেন
		do_action( 'woocommerce_check_cart_items' );
		if ( wc_notice_count( 'error' ) ) {
			remove_all_actions( 'woocommerce_check_cart_items' );
			return;
		}
		nocache_headers();
		wp_safe_redirect( wc_get_checkout_url() );
		exit;
	}
	if ( $empty && nr_ordering() ) {
		// removed_item না থাকলে WooCommerce সরানো জিনিসটা ভুলে যায়, তখন "ফিরিয়ে আনুন" কাজ করে না
		wp_safe_redirect( isset( $_GET['removed_item'] ) ? add_query_arg( 'removed_item', '1', wc_get_cart_url() ) : wc_get_cart_url() ); // phpcs:ignore
		exit;
	}
}, 5 );

add_filter( 'body_class', function ( $c ) {
	return nr_ordering() ? array_merge( $c, [ 'nr-one' ] ) : $c;
} );

/** ব্যাগের জিনিসগুলো: ছবি, নাম, পরিমাণ, সরানো, দাম। $gone দিলে এইমাত্র সরানো জিনিসটা ফেরানোর বোতামও থাকে। */
function nr_order_lines( $gone = '', $fresh = false ) {
	$html = '';
	foreach ( WC()->cart->get_cart() as $key => $line ) {
		$p = apply_filters( 'woocommerce_cart_item_product', $line['data'], $line, $key );
		if ( ! $p || ! $p->exists() || $line['quantity'] <= 0 || ! apply_filters( 'woocommerce_checkout_cart_item_visible', true, $line, $key ) ) {
			continue;
		}
		$name = wp_strip_all_tags( implode( ', ', array_filter( array_slice( nr_line_name( $p ) ?: [ $p->get_name() ], 0, 2 ) ) ) );
		$qty  = woocommerce_quantity_input( [ 'input_name' => "nr_qty[$key]", 'input_value' => $line['quantity'], 'min_value' => 1, 'max_value' => $p->get_max_purchase_quantity(), 'product_name' => $name ], $p, false );
		$drop = '<a role="button" href="' . esc_url( wc_get_cart_remove_url( $key ) ) . '" class="remove" aria-label="' . esc_attr( nr_t( "$name সরান", 'Remove ' . nr_english( $name ) ) ) . '">&times;</a>';
		$html .= '<li class="nr-line" data-key="' . esc_attr( $key ) . '" data-id="' . (int) $p->get_id() . '">'
			. apply_filters( 'woocommerce_cart_item_thumbnail', $p->get_image(), $line, $key )
			. '<div class="nr-line-name">' . wp_kses_post( nr_pre_tag( apply_filters( 'woocommerce_cart_item_name', $p->get_name(), $line, $key ), $line ) ) . wc_get_formatted_cart_item_data( $line ) . '</div>'
			. '<div class="nr-line-sum">' . apply_filters( 'woocommerce_cart_item_subtotal', WC()->cart->get_product_subtotal( $p, $line['quantity'] ), $line, $key ) . '</div>'
			. '<div class="nr-line-qty">' . apply_filters( 'woocommerce_cart_item_quantity', $qty, $key, $line ) . '</div>'
			. apply_filters( 'woocommerce_cart_item_remove_link', $drop, $key ) . '</li>';
	}
	$old = $gone ? ( WC()->cart->get_removed_cart_contents()[ $gone ] ?? null ) : null;
	if ( $old ) {
		$x     = nr_line_name( wc_get_product( $old['variation_id'] ?: $old['product_id'] ) );
		$name  = $x ? implode( ', ', array_filter( array_slice( $x, 0, 2 ) ) ) : get_the_title( $old['product_id'] );
		$html .= '<li class="nr-undo"><span>' . esc_html( nr_t( "$name বাদ দেওয়া হয়েছে।", nr_english( $name ) . ' removed.' ) ) . '</span><button type="button" data-back="' . esc_attr( $gone ) . '">' . nr_t( 'ফিরিয়ে আনুন', 'Put it back' ) . '</button></li>';
	}
	// বদল হলে সময়টাও বদলায়, তাই WooCommerce-এর script সবসময় server-এর আসল সংখ্যাটাই বসায়
	return '<ul class="nr-lines"' . ( $fresh ? ' data-t="' . esc_attr( microtime( true ) ) . '"' : '' ) . '>' . $html . '</ul>';
}
add_action( 'woocommerce_checkout_before_customer_details', function () {
	if ( ! nr_ordering() ) {
		return;
	}
	echo '<section class="nr-order"><h2 class="visually-hidden">' . nr_t( 'আপনার পণ্য', 'Your items' ) . '</h2>' . nr_order_lines() . nr_road() . '<div class="nr-sent" hidden></div>'; // phpcs:ignore
	if ( wc_coupons_enabled() ) {
		// ফোনে কুপনের ঘরটা চাইলে তবেই খোলে, যাতে নাম-ঠিকানা আগে চোখে পড়ে
		echo '<button type="button" class="nr-coupon-open" data-coupon-open aria-expanded="false">' . nr_t( 'কুপন কোড আছে?', 'Have a coupon?' ) . '</button><div class="nr-coupon"><input type="text" class="input-text" autocomplete="off" autocapitalize="characters" aria-label="' . nr_t( 'কুপন কোড', 'Coupon code' ) . '" placeholder="' . nr_t( 'কুপন কোড', 'Coupon code' ) . '"><button type="button" class="button" data-coupon>' . nr_t( 'কুপন দিন', 'Apply' ) . '</button></div><div class="nr-coupon-said" role="status"></div>'; // phpcs:ignore
	}
	echo nr_points_box() . '</section>'; // phpcs:ignore
}, 5 );
add_action( 'wp', function () {
	if ( nr_ordering() ) {
		// কুপনের ঘর পণ্যের নিচে আছে, উপরে আবার লাগে না। নাম, মোবাইল আর ঠিকানার বাইরে কিছু চাওয়া হয় না।
		remove_action( 'woocommerce_before_checkout_form', 'woocommerce_checkout_coupon_form', 10 );
		if ( nr_simple_checkout() ) {
			add_filter( 'woocommerce_enable_order_notes_field', '__return_false' );
		}
	}
} );
add_action( 'woocommerce_review_order_after_submit', function () {
	if ( nr_one_page() ) {
		echo '<a class="btn btn-line nr-wa-order" href="' . nr_wa_attr( nr_cart_message() ) . '">' . nr_known( 'wa' ) . nr_t( 'WhatsApp-এ অর্ডার', 'Order on WhatsApp' ) . '</a>'; // phpcs:ignore
	}
} );

/** ক্রেতা যে লাইনগুলো বদলেছেন শুধু সেগুলো। স্টকের বেশি নেওয়া যায় না। সরানো লাইনের key ফেরত দেয়। */
function nr_take_lines( $sent ) {
	$gone = '';
	foreach ( (array) ( $sent['nr_qty'] ?? [] ) as $key => $n ) {
		$line = WC()->cart->get_cart_item( (string) $key );
		if ( ! $line || ! is_numeric( $n ) ) {
			continue;
		}
		$max = $line['data']->get_max_purchase_quantity();
		$n   = wc_stock_amount( $max > 0 ? min( $n, $max ) : $n );
		if ( $n <= 0 ) {
			$gone = WC()->cart->remove_cart_item( $key ) ? $key : $gone;
		} elseif ( $n !== $line['quantity'] && apply_filters( 'woocommerce_update_cart_validation', true, $key, $line, $n ) ) {
			WC()->cart->set_quantity( $key, $n, false );
		}
	}
	if ( is_string( $sent['nr_back'] ?? null ) && isset( WC()->cart->get_removed_cart_contents()[ $sent['nr_back'] ] ) ) {
		WC()->cart->restore_cart_item( $sent['nr_back'] );
	}
	return $gone;
}
// হিসাব নতুন করার ঠিক আগে। nonce WooCommerce আগেই মিলিয়ে নেয়।
add_action( 'woocommerce_checkout_update_order_review', function ( $post ) {
	parse_str( $post, $sent );
	if ( ! nr_one_page() || ! array_intersect_key( $sent, [ 'nr_qty' => 1, 'nr_back' => 1 ] ) ) {
		return;
	}
	$gone = nr_take_lines( $sent );
	if ( WC()->cart->is_empty() ) {
		WC()->session->set( 'reload_checkout', true );
	}
	add_filter( 'nr_changed', function () use ( $gone ) {
		return [ $gone, true ];
	} );
} );
add_filter( 'woocommerce_update_order_review_fragments', function ( $f ) {
	if ( nr_one_page() ) {
		$f['.nr-lines']     = nr_order_lines( ...apply_filters( 'nr_changed', [ '', false ] ) );
		$f['span.nr-count'] = nr_count_html();
		$f['b.nr-sum']      = nr_order_sum();
	}
	return $f;
} );
/** ফোনের নিচের বারে মোট দাম। */
function nr_order_sum() {
	return '<b class="nr-sum">' . wp_kses_post( WC()->cart->get_total() ) . '</b>';
}
// পরিমাণ বদলে সাথে সাথে অর্ডার চাপলে, বা script ছাড়া, পর্দায় যা লেখা সেটাই অর্ডার হয়
add_action( 'woocommerce_before_checkout_process', function () {
	if ( nr_one_page() && ! empty( $_POST['nr_qty'] ) ) { // phpcs:ignore
		nr_take_lines( wp_unslash( $_POST ) ); // phpcs:ignore
		WC()->cart->calculate_totals();
	}
} );
