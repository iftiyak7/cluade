<?php
/** WooCommerce-এর ব্যাগ, চেকআউট আর হিসাবের পাতা এই ডিজাইনে। হিসাব আর অর্ডার পুরোটাই WooCommerce-এর। */
defined( 'ABSPATH' ) || exit;

add_filter( 'woocommerce_enqueue_styles', '__return_empty_array' );

// যে অংশগুলো টেমপ্লেট নিজে দেখায়, WooCommerce যেন আবার না দেখায়
remove_action( 'woocommerce_before_main_content', 'woocommerce_output_content_wrapper', 10 );
remove_action( 'woocommerce_before_main_content', 'woocommerce_breadcrumb', 20 );
remove_action( 'woocommerce_after_main_content', 'woocommerce_output_content_wrapper_end', 10 );
remove_action( 'woocommerce_sidebar', 'woocommerce_get_sidebar', 10 );
remove_action( 'woocommerce_before_single_product', 'woocommerce_output_all_notices', 10 );
foreach ( [ 'title' => 5, 'rating' => 10, 'price' => 10, 'excerpt' => 20, 'add_to_cart' => 30, 'meta' => 40, 'sharing' => 50 ] as $nr_part => $nr_at ) {
	remove_action( 'woocommerce_single_product_summary', "woocommerce_template_single_$nr_part", $nr_at );
}
remove_action( 'woocommerce_after_single_product_summary', 'woocommerce_output_product_data_tabs', 10 );
remove_action( 'woocommerce_after_single_product_summary', 'woocommerce_upsell_display', 15 );
remove_action( 'woocommerce_after_single_product_summary', 'woocommerce_output_related_products', 20 );
remove_action( 'woocommerce_cart_collaterals', 'woocommerce_cross_sell_display' );

/**
 * পেজ builder-এ বানানো পুরোনো হোম থাকলেও নতুন হোমটাই দেখায়, যদি না Customize-এ নিজের বানানো হোম চাওয়া হয়।
 * Elementor দিয়ে হোম বদলানোর সময় front-page.php চলে না: সেখানে the_content() নেই, তাই editor লোডিং-এ আটকে যায়।
 */
add_filter( 'template_include', function ( $t ) {
	if ( ! is_front_page() ) {
		return $t;
	}
	return nr_own_home() ? NR_DIR . '/front-page.php' : ( 'front-page.php' === basename( $t ) ? NR_DIR . '/page.php' : $t );
}, 9999 );

/** script না চললে ফর্মে সাইজের নম্বর থাকে না। WooCommerce ব্যাগে রাখার ঠিক আগে সাইজ দেখে নম্বরটা মিলিয়ে দেওয়া। */
add_action( 'wp_loaded', function () {
	// phpcs:disable WordPress.Security.NonceVerification
	if ( empty( $_POST['add-to-cart'] ) || ! isset( $_POST['variation_id'] ) || '' !== $_POST['variation_id'] ) {
		return;
	}
	$p    = wc_get_product( absint( $_POST['add-to-cart'] ) );
	$want = array_filter( $_POST, function ( $k ) {
		return 0 === strpos( $k, 'attribute_' );
	}, ARRAY_FILTER_USE_KEY );
	if ( $p && $p->is_type( 'variable' ) && $want ) {
		$_REQUEST['variation_id'] = WC_Data_Store::load( 'product' )->find_matching_product_variation( $p, wc_clean( wp_unslash( $want ) ) );
	}
	// phpcs:enable
}, 15 );

/** ব্যাগের গোনা আর মোট দাম (পাশের বয়ামে দেখায়)। */
function nr_count_html() {
	$n   = WC()->cart ? WC()->cart->get_cart_contents_count() : 0;
	$sum = WC()->cart ? round( (float) WC()->cart->get_displayed_subtotal() ) : 0;
	return '<span class="count nr-count" data-n="' . (int) $n . '" data-sum="' . $sum . '">' . nr_bn( $n ) . '</span>';
}
add_filter( 'woocommerce_add_to_cart_fragments', function ( $f ) {
	$f['span.nr-count'] = nr_count_html();
	return $f;
} );

/** ব্যাগের একটা লাইনের নাম আর সাইজ, দোকানে যেমন দেখায়। */
function nr_line_name( $product ) {
	$item = $product ? nr_item( $product->get_id() ) : null;
	return $item ? [ $item['name'], $item['sizes'][ $item['at'] ]['label'], $item['sizes'][ $item['at'] ] ] : null;
}
add_filter( 'woocommerce_cart_item_name', function ( $html, $line ) {
	$x = nr_line_name( $line['data'] ?? null );
	if ( ! $x ) {
		return $html;
	}
	$name = is_checkout() ? esc_html( $x[0] ) : '<a href="' . esc_url( $x[2]['url'] ) . '">' . esc_html( $x[0] ) . '</a>';
	return $name . ( $x[1] ? '<span class="meta">' . esc_html( $x[1] ) . '</span>' : '' );
}, 20, 2 );
// সংখ্যার ঘরের নাম (স্ক্রিন রিডারের জন্য): "মধু, ৫০০ গ্রাম কয়টি"
add_filter( 'woocommerce_quantity_input_args', function ( $args, $product ) {
	$x = nr_line_name( $product );
	if ( $x ) {
		$full                 = trim( "$x[0], $x[1]", ', ' );
		$args['product_name'] = nr_t( $full, nr_english( $full ) );
	}
	return $args;
}, 20, 2 );
add_filter( 'woocommerce_cart_item_thumbnail', function ( $html, $line ) {
	$x = nr_line_name( $line['data'] ?? null );
	return $x ? '<span class="pic' . ( nr_pic( $x[2] )[3] ? '' : ' photo' ) . '">' . nr_pic_html( $x[2] ) . '</span>' : $html;
}, 20, 2 );
add_filter( 'woocommerce_order_item_name', function ( $html, $line ) {
	if ( ! is_order_received_page() && ! is_view_order_page() ) {
		return $html;
	}
	$x = nr_line_name( $line->get_product() );
	return $x ? esc_html( $x[0] ) . ( $x[1] ? '<span class="meta">' . esc_html( $x[1] ) . '</span>' : '' ) : $html;
}, 20, 2 );
// সাইজ নামের সাথেই দেখানো হয়েছে, নিচে আবার লেখার দরকার নেই
add_filter( 'woocommerce_order_item_get_formatted_meta_data', function ( $meta, $line ) {
	if ( ! function_exists( 'is_order_received_page' ) || ! ( is_order_received_page() || is_view_order_page() ) || ! is_callable( [ $line, 'get_variation_id' ] ) || ! $line->get_variation_id() ) {
		return $meta;
	}
	return array_filter( $meta, function ( $m ) {
		return 0 !== strpos( $m->key, 'pa_' ) && 0 !== strpos( $m->key, 'attribute_' );
	} );
}, 20, 2 );

/** এলাকা ভাগ করা না থাকলে (সবার জন্য একই চার্জের তালিকা) ব্যাগে ঠিকানা বদলানোর ঘরের কাজ নেই। */
function nr_has_zones() {
	static $has = null;
	return $has = $has ?? (bool) WC_Shipping_Zones::get_zones();
}
add_filter( 'woocommerce_shipping_show_shipping_calculator', function ( $show ) {
	return $show && nr_has_zones();
} );

/** ব্যাগের জিনিস WhatsApp-এর মেসেজে। */
function nr_cart_message() {
	$rows = [ nr_t( 'আসসালামু আলাইকুম, NOORIYAH থেকে অর্ডার করতে চাই।', 'Assalamu alaikum, I would like to order from NOORIYAH.' ), '' ];
	$i    = 0;
	foreach ( WC()->cart->get_cart() as $line ) {
		$x      = nr_line_name( $line['data'] );
		$name   = $x ? nr_t( $x[0], nr_english( $x[0] ) ) . ( $x[1] ? ', ' . nr_t( $x[1], nr_english( $x[1] ) ) : '' ) : $line['data']->get_name();
		$name  .= null === nr_pre( $line['data'] ) ? '' : nr_t( ' (প্রি-অর্ডার)', ' (pre-order)' );
		$rows[] = nr_bn( ++$i ) . ". $name × " . nr_bn( $line['quantity'] ) . ' = ' . nr_taka( $line['line_subtotal'] );
	}
	$ask = nr_t( [ 'পণ্যের দাম', 'নাম', 'ফোন', 'ঠিকানা' ], [ 'Subtotal', 'Name', 'Phone', 'Address' ] );
	return implode( "\n", array_merge( $rows, [ '', "$ask[0]: " . nr_taka( WC()->cart->get_cart_contents_total() ), '', "$ask[1]: ", "$ask[2]: ", "$ask[3]: " ] ) );
}
add_action( 'woocommerce_proceed_to_checkout', function () {
	echo '<a class="btn btn-line" href="' . nr_wa_attr( nr_cart_message() ) . '">' . nr_known( 'wa' ) . 'WhatsApp-এ অর্ডার</a>'; // phpcs:ignore
}, 30 );
// ব্যাগের "পণ্য" হিসাবটা ব্যাগের পাতা আর চেকআউটে একই রকম থাকে
add_action( 'woocommerce_cart_is_empty', function () {
	echo '<p class="note">পছন্দের জিনিস রাখলে এখানেই পাবেন।</p>';
}, 20 );

/**
 * চেকআউট: শুধু নাম, মোবাইল, ঠিকানা।
 * ব্যাগের পেজ থেকেই অর্ডার চালু থাকলে Checkout Field Editor-এর বাড়তি ঘরও দেখায় না। আলাদা চেকআউট পেজ হলে তার নিয়মই চলে।
 */
function nr_field_editor() {
	return class_exists( 'THWCFD' ) || defined( 'THWCFD_VERSION' );
}
function nr_simple_checkout() {
	return nr_opt( 'simple_checkout' ) && ( nr_one_page() || ! nr_field_editor() );
}
function nr_three_fields( $f ) {
	if ( ! nr_simple_checkout() ) {
		return $f;
	}
	$keep = [
		'billing_first_name' => [ 'আপনার নাম', '', 'name', 10 ],
		'billing_phone'      => [ 'মোবাইল নম্বর', '01XXXXXXXXX', 'tel', 20 ],
		'billing_address_1'  => [ 'সম্পূর্ণ ঠিকানা', 'গ্রাম বা বাসা, থানা, জেলা', 'street-address', 30 ],
	];
	$out  = [];
	foreach ( $keep as $k => $x ) {
		$out[ $k ] = array_merge( $f['billing'][ $k ] ?? [], [ 'label' => $x[0], 'placeholder' => $x[1], 'autocomplete' => $x[2], 'priority' => $x[3], 'required' => true, 'class' => [ 'form-row-wide' ], 'label_class' => [] ] );
	}
	$out['billing_phone']['type'] = 'tel';
	$f['billing']  = $out;
	// ডেলিভারির ঠিকানার ঘর লুকানো থাকে, কিন্তু অর্ডারে একই নাম-ঠিকানা সেখানেও জমা হয় (কুরিয়ারের প্লাগইন ওখান থেকে পড়ে)
	$f['shipping'] = array_intersect_key( $f['shipping'] ?? [], [ 'shipping_first_name' => 1, 'shipping_address_1' => 1, 'shipping_country' => 1 ] );
	if ( isset( $f['order']['order_comments'] ) ) {
		$f['order']['order_comments'] = array_merge( $f['order']['order_comments'], [ 'label' => 'কিছু বলার থাকলে', 'placeholder' => 'যেমন কখন পেলে সুবিধা' ] );
	}
	return $f;
}
add_filter( 'woocommerce_checkout_fields', 'nr_three_fields', 9 );
// ওই প্লাগইন তার ঘরগুলো 1000-এ বসায়, তাই তার পরে আরেকবার। CartFlows-এর ল্যান্ডিং পেজের ঘরে হাত দিই না।
add_filter( 'woocommerce_checkout_fields', function ( $f ) {
	return nr_field_editor() && ! is_singular( 'cartflows_step' ) && empty( $_POST['_wcf_checkout_id'] ) ? nr_three_fields( $f ) : $f; // phpcs:ignore
}, 2000 );
add_filter( 'woocommerce_ship_to_different_address_checked', function ( $on ) {
	return nr_simple_checkout() ? false : $on;
} );
add_filter( 'body_class', function ( $c ) {
	return is_checkout() && nr_simple_checkout() ? array_merge( $c, [ 'nr-simple' ] ) : $c;
} );
add_filter( 'woocommerce_checkout_posted_data', function ( $d ) {
	if ( nr_simple_checkout() ) {
		$d['ship_to_different_address'] = false;
		foreach ( [ 'billing_country', 'shipping_country' ] as $k ) {
			$d[ $k ] = empty( $d[ $k ] ) ? WC()->countries->get_base_country() : $d[ $k ];
		}
	}
	return $d;
} );
/** দুই ঠিকানা একই হলে, বা ডেলিভারির ঠিকানা আলাদা না থাকলে, ক্রেতাকে একবারই দেখানো। */
add_filter( 'woocommerce_order_needs_shipping_address', function ( $needs, $x, $order ) {
	return $needs && nr_front() && ( ! $order->get_shipping_address_1() || $order->get_shipping_address_1() === $order->get_billing_address_1() ) ? false : $needs;
}, 20, 3 );
add_filter( 'woocommerce_cart_shipping_method_full_label', function ( $html, $m ) {
	$name = trim( preg_replace( '/\s*\(\s*free\s*\)\s*$/i', '', rtrim( $m->get_label(), ': ' ) ) );
	$free = $m->cost <= 0;
	if ( $free && $name === $m->get_label() && 'free_shipping' !== $m->get_method_id() && 'local_pickup' !== $m->get_method_id() ) {
		return $html;
	}
	// দোকানের এই তিনটা নাম WooCommerce-এ English-এ লেখা। অন্য নাম দিলে যা লেখা আছে তা-ই দেখায়।
	$bangla = [ 'inside jashore municipality' => 'যশোর শহরের ভেতরে', 'store pickup' => 'দোকান থেকে নিজে নেব', 'outside jashore city' => 'যশোরের বাইরে' ];
	$name   = nr_en() ? $name : ( $bangla[ strtolower( $name ) ] ?? $name );
	return '<span>' . esc_html( $name ) . '</span>' . ( $free ? '<span class="free">' . nr_t( 'ফ্রি', 'Free' ) . '</span>' : wc_price( $m->cost ) );
}, 20, 2 );
/** ফোনে বাংলা সংখ্যা (০১৭...) লিখলেও অর্ডার আটকায় না। */
add_filter( 'woocommerce_process_checkout_field_billing_phone', function ( $v ) {
	return strtr( (string) $v, array_combine( [ '০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯' ], range( '0', '9' ) ) );
} );
add_filter( 'woocommerce_order_button_text', function () {
	return nr_one_page() ? nr_t( 'অর্ডার করুন', 'Place order' ) : 'অর্ডার নিশ্চিত করুন';
} );
add_filter( 'woocommerce_order_button_html', function ( $html ) {
	return str_replace( 'class="button', 'class="btn btn-main button', $html );
} );

/** ধন্যবাদের পাতায় পরের কাজ। */
add_action( 'woocommerce_thankyou', function ( $id ) {
	$order = wc_get_order( $id );
	if ( ! $order || $order->has_status( 'failed' ) ) {
		return;
	}
	$no   = $order->get_order_number();
	$text = 'ফোন বা WhatsApp-এ অর্ডার নিশ্চিত করব। পণ্য এলে ডেলিভারিকর্মীর সামনেই খুলে দেখে নিন, টাকা তার পরে।';
	if ( nr_bkash_order( $order ) ) {
		$trx  = '<b>' . esc_html( $order->get_transaction_id() ) . '</b>';
		$text = nr_t( "bKash-এর টাকা (TrxID $trx) মিলিয়ে দেখে ফোন বা WhatsApp-এ জানাব। পণ্য এলে ডেলিভারিকর্মীর সামনেই খুলে দেখে নিন।", "We will check the bKash payment (TrxID $trx) and tell you by phone or WhatsApp. When it arrives, open it in front of the delivery person." );
	}
	$pre = nr_order_pre( $order );
	if ( null !== $pre ) {
		$text .= '</p><p>' . esc_html( $pre ? nr_t( 'প্রি-অর্ডারের পণ্য ' . nr_pre_when( $pre ) . '।', 'Your pre-order ' . nr_pre_when( $pre ) . '.' ) : nr_t( 'প্রি-অর্ডারের পণ্য এলেই পাঠাব, তারিখ ফোনে জানাব।', 'Your pre-order ships as soon as it arrives. We will call you with the date.' ) );
	}
	echo '<div class="next"><h2>এরপর</h2><p>' . $text . '</p>'
		. '<div class="acts"><a class="btn btn-main" href="' . esc_url( nr_wa( 'আসসালামু আলাইকুম, আমার অর্ডার নম্বর ' . nr_digits( $no ) . '।' ) ) . '">' . nr_known( 'wa' ) . 'অর্ডার নিয়ে কথা বলুন</a><a class="btn btn-line" href="' . esc_url( nr_shop_url() ) . '">আরও দেখুন</a></div></div>'; // phpcs:ignore
}, 5 );

/** খোঁজা, server-এ: বাংলা, English বা Banglish। নিয়মটা app.js-এর find()-এর মতোই। */
function nr_find( $q ) {
	$norm  = function ( $s ) {
		return trim( preg_replace( '/[^\p{L}\p{M}\p{N}]+/u', ' ', mb_strtolower( class_exists( 'Normalizer' ) ? Normalizer::normalize( $s ) : $s ) ) );
	};
	$loose = function ( $s ) {
		return preg_replace( '/(.)\1+/u', '$1', str_replace( 'h', '', preg_replace( '/[aeiou]/', '', preg_replace( '/ch|c/', 'k', str_replace( 'sh', 's', $s ) ) ) ) );
	};
	$words = array_filter( explode( ' ', $norm( $q ) ), 'strlen' );
	$items = nr_items();
	if ( ! $words ) {
		return $items;
	}
	$cats = nr_cats();
	$text = array_map( function ( $i ) use ( $norm, $cats ) {
		return $norm( "{$i['name']} {$i['find']} " . ( $cats[ $i['cat'] ]['name'] ?? '' ) );
	}, $items );
	$pick = function ( $test ) use ( $items, $text, $words ) {
		return array_filter( $items, function ( $key ) use ( $test, $text, $words ) {
			foreach ( $words as $w ) {
				if ( ! $test( $text[ $key ], $w ) ) {
					return false;
				}
			}
			return true;
		}, ARRAY_FILTER_USE_KEY );
	};
	return $pick( function ( $t, $w ) {
		return false !== strpos( $t, $w );
	} ) ?: $pick( function ( $t, $w ) use ( $loose ) {
		$l = $loose( $w );
		foreach ( strlen( $l ) > 1 ? explode( ' ', $t ) : [] as $x ) {
			$y = $loose( $x );
			if ( 0 === strpos( $y, $l ) || ( strlen( $y ) > 1 && 0 === strpos( $l, $y ) && strlen( $l ) - strlen( $y ) < 2 ) ) {
				return true;
			}
		}
		return false;
	} );
}
// পণ্য খুঁজে একটাই পেলে WooCommerce সোজা তার পেজে নেয়, সেটা নিজের খোঁজার নিয়মে চলুক
add_filter( 'woocommerce_redirect_single_search_result', '__return_false' );
