<?php
/**
 * অর্ডার ট্র্যাক।
 * ক্রেতা অর্ডার নম্বর আর মোবাইল নম্বর দিলে দেখেন অর্ডারটা এখন কোথায়। ধাপ চারটা: পেয়েছি, নিশ্চিত, কুরিয়ারে, পৌঁছেছে।
 * দোকান থেকে: অর্ডার খুলে ডান পাশের "ট্র্যাকিং" বাক্সে, বা Orders তালিকায় কয়েকটা একসাথে।
 * পেজে ক্রেতার নাম, ঠিকানা বা নম্বর কখনো দেখায় না, কারণ লিংকটা অন্য কারও হাতেও যেতে পারে।
 */
defined( 'ABSPATH' ) || exit;

const NR_STEPS = [ '' => 0, 'sure' => 1, 'sent' => 2, 'done' => 3 ];

/* ── ধাপ ── */
function nr_step( $order ) {
	if ( $order->has_status( 'completed' ) ) {
		return 'done';
	}
	return $order->get_meta( '_nr_sent' ) ? 'sent' : ( $order->get_meta( '_nr_sure' ) ? 'sure' : '' );
}
/** ধাপ বদলানো। WooCommerce-এর অবস্থাও সাথে মেলে: পৌঁছেছে মানে Completed, নিশ্চিত বা কুরিয়ারে মানে Processing। */
function nr_set_step( $order, $to ) {
	if ( nr_step( $order ) === $to || $order->has_status( [ 'cancelled', 'refunded', 'failed' ] ) ) {
		return;
	}
	foreach ( [ 'sure', 'sent' ] as $k ) {
		if ( NR_STEPS[ $to ] < NR_STEPS[ $k ] ) {
			$order->delete_meta_data( "_nr_$k" );
		} elseif ( $to === $k && ! $order->get_meta( "_nr_$k" ) ) {
			$order->update_meta_data( "_nr_$k", time() );
		}
	}
	if ( 'done' === $to ) {
		$order->set_status( 'completed' );
	} elseif ( $order->has_status( 'completed' ) || ( '' !== $to && $order->has_status( [ 'on-hold', 'pending' ] ) ) ) {
		$order->set_status( 'processing' );
	}
	$order->save();
}
// bKash মিলিয়ে অর্ডারটা Processing করলে সেটাই নিশ্চিত করা
add_action( 'woocommerce_order_status_on-hold_to_processing', function ( $id, $order ) {
	if ( ! $order->get_meta( '_nr_sure' ) && ! $order->get_meta( '_nr_sent' ) ) {
		$order->update_meta_data( '_nr_sure', time() );
		$order->save_meta_data();
	}
}, 10, 2 );

function nr_order_is_pickup( $order ) {
	foreach ( $order->get_shipping_methods() as $m ) {
		if ( nr_is_pickup( $m->get_method_id(), $m->get_name() ) ) {
			return true;
		}
	}
	return false;
}
/** কুরিয়ারের নাম আর কোড: [ নাম, কোড, লিংক ]। কোডের ঘরে পুরো লিংক দিলে সেটা চাপা যায়। */
function nr_courier( $order ) {
	$code = trim( (string) $order->get_meta( '_nr_code' ) );
	$url  = preg_match( '~^https?://~i', $code ) ? $code : '';
	return [ trim( (string) $order->get_meta( '_nr_courier' ) ), $url ? '' : $code, $url ];
}

/** ক্রেতা যে সিঁড়িটা দেখেন: যেটুকু হয়েছে সেটুকু সবুজ, তারিখ শুধু যেটা সত্যিই লেখা আছে। */
function nr_steps_html( $order ) {
	$stop = [
		'cancelled' => nr_t( 'এই অর্ডারটা বাতিল হয়েছে।', 'This order was cancelled.' ),
		'refunded'  => nr_t( 'এই অর্ডারের টাকা ফেরত দেওয়া হয়েছে।', 'This order was refunded.' ),
		'failed'    => nr_t( 'এই অর্ডারটা সম্পূর্ণ হয়নি।', 'This order was not completed.' ),
	][ $order->get_status() ] ?? '';
	if ( $stop ) {
		return '<p class="halt">' . esc_html( $stop . nr_t( ' ভুল মনে হলে আমাদের জানান।', ' If that looks wrong, tell us.' ) ) . '</p>';
	}
	$at   = NR_STEPS[ nr_step( $order ) ];
	$here = nr_order_is_pickup( $order );
	$day  = function ( $t ) {
		return $t ? nr_pre_day( wp_date( 'Y-m-d', $t instanceof DateTime ? $t->getTimestamp() : (int) $t ) ) : '';
	};
	$pre  = nr_order_pre( $order );
	$wait = null === $pre ? '' : nr_t( 'প্রি-অর্ডার: ', 'Pre-order: ' ) . nr_pre_when( $pre ) . nr_t( '।', '.' );
	list( $by, $code, $url ) = nr_courier( $order );
	$way  = '';
	if ( ! $here && ( $by || $code || $url ) ) {
		$way = '<span class="way">' . ( $by ? '<b>' . esc_html( $by ) . '</b>' : '' ) . ( $code ? '<code>' . esc_html( $code ) . '</code>' : '' ) . ( $url ? '<a href="' . esc_url( $url ) . '" rel="noopener">' . nr_t( 'কুরিয়ারের পেজে দেখুন', 'See it on the courier page' ) . '</a>' : '' ) . '</span>';
	}
	$paid = nr_bkash_order( $order ) && $order->has_status( 'on-hold' );
	$rows = [
		[ 'bag', nr_t( 'অর্ডার পেয়েছি', 'Order received' ), $day( $order->get_date_created() ), $paid ? nr_t( 'bKash-এর টাকা মিলিয়ে দেখছি।', 'Checking the bKash payment.' ) : nr_t( 'ফোন বা WhatsApp-এ নিশ্চিত করব।', 'We will confirm by phone or WhatsApp.' ) ],
		[ 'check', nr_t( 'নিশ্চিত হয়েছে, প্যাকেট করছি', 'Confirmed, packing it' ), $day( $order->get_meta( '_nr_sure' ) ), $wait ],
		$here
			? [ 'shelf', nr_t( 'দোকানে তৈরি আছে', 'Ready at the shop' ), $day( $order->get_meta( '_nr_sent' ) ), nr_t( 'এসে নিয়ে যেতে পারেন।', 'You can come and pick it up.' ) ]
			: [ 'truck', nr_t( 'কুরিয়ারে দেওয়া হয়েছে', 'Handed to the courier' ), $day( $order->get_meta( '_nr_sent' ) ), nr_t( 'ডেলিভারিকর্মী ফোন করবেন, ফোনটা খোলা রাখুন।', 'The delivery person will call, keep your phone on.' ) ],
		[ 'home', $here ? nr_t( 'হাতে পেয়েছেন', 'Picked up' ) : nr_t( 'পৌঁছে গেছে', 'Delivered' ), $day( $order->get_date_completed() ), '' ],
	];
	$html = '';
	foreach ( $rows as $i => list( $icon, $name, $when, $note ) ) {
		$is    = 3 === $at || $i < $at ? 'did' : ( $i === $at ? 'now' : 'todo' );
		$html .= "<li class=\"$is\"" . ( $i === $at ? ' aria-current="step"' : '' ) . '><span class="bud">' . nr_icon( $icon ) . '</span><b>' . esc_html( $name ) . '</b>'
			. ( 'todo' === $is ? '<span class="visually-hidden">' . nr_t( 'এখনো বাকি', 'Not yet' ) . '</span>' : ( $when ? '<small>' . esc_html( $when ) . '</small>' : '' ) )
			. ( 2 === $i && 'todo' !== $is ? $way : '' )
			. ( ( $i === $at || ( $wait && 1 === $i && 0 === $at ) ) && $note ? '<p>' . esc_html( $note ) . '</p>' : '' ) . '</li>';
	}
	return "<ol class=\"stem\">$html</ol>";
}

/* ── খুঁজে বের করা ── */
/** "১২৩৪", "#1234" বা "1234" থেকে অর্ডার। নম্বর বানানোর প্লাগইন থাকলে তারটাও মেলে। */
function nr_find_order( $no ) {
	$no = preg_replace( '/[\s#]+/u', '', nr_ascii( (string) $no ) );
	if ( '' === $no || strlen( $no ) > 40 ) {
		return null;
	}
	$fits = function ( $o ) use ( $no ) {
		return $o instanceof WC_Order && 'shop_order' === $o->get_type() && ! $o->has_status( [ 'checkout-draft', 'auto-draft', 'trash' ] ) && 0 === strcasecmp( ltrim( nr_ascii( (string) $o->get_order_number() ), '#' ), $no );
	};
	$o = ctype_digit( $no ) && strlen( $no ) < 19 ? wc_get_order( (int) $no ) : null;
	if ( $o && $fits( $o ) ) {
		return $o;
	}
	foreach ( [ '_order_number_formatted', '_order_number' ] as $k ) {
		$o = wc_get_orders( [ 'limit' => 1, 'type' => 'shop_order', 'meta_key' => $k, 'meta_value' => $no ] )[0] ?? null; // phpcs:ignore
		if ( $o && $o->get_meta( $k ) === $no && $fits( $o ) ) {
			return $o;
		}
	}
	return null;
}
/** অর্ডারের গোপন চাবি: লিংকে এটা না মিললে কিছুই দেখায় না। WooCommerce-এর নিজের চাবিটা লিংকে দিই না। */
function nr_track_key( $order ) {
	return substr( hash_hmac( 'sha256', 'track|' . $order->get_id() . '|' . $order->get_order_key(), wp_salt( 'auth' ) ), 0, 16 );
}
function nr_track_args( $order ) {
	return [ 'ord' => ltrim( (string) $order->get_order_number(), '#' ), 'k' => nr_track_key( $order ) ];
}
function nr_track_url( $order, $page = 'track' ) {
	$id = nr_page( $page );
	return $id ? add_query_arg( array_map( 'rawurlencode', nr_track_args( $order ) ), get_permalink( $id ) ) : '';
}
/** লিংকে যে অর্ডারের কথা বলা, চাবি মিললে সেটা। */
function nr_linked_order() {
	// phpcs:disable WordPress.Security
	$no  = $_GET['ord'] ?? '';
	$key = $_GET['k'] ?? '';
	// phpcs:enable
	$o = is_string( $no ) && is_string( $key ) && 16 === strlen( $key ) ? nr_find_order( sanitize_text_field( wp_unslash( $no ) ) ) : null;
	return $o && hash_equals( nr_track_key( $o ), $key ) ? $o : null;
}
/** একজনের বারবার চেষ্টা আটকানো। $add না দিলে শুধু দেখে। */
function nr_too_many( $what, $who, $max, $for, $add = false ) {
	$k = 'nr_try_' . md5( "$what|$who" );
	$n = (int) get_transient( $k );
	if ( $add ) {
		set_transient( $k, ++$n, $for );
	}
	return $n >= $max;
}
function nr_posted( $k, $lines = false ) {
	$v = $_POST[ $k ] ?? ''; // phpcs:ignore
	$v = is_string( $v ) ? wp_unslash( $v ) : '';
	return trim( $lines ? sanitize_textarea_field( $v ) : sanitize_text_field( $v ) );
}

/** ট্র্যাক আর অভিযোগের পেজে যা হলো: ভুলের কথা আর আগে লেখা জিনিস। */
function nr_help( $set = null ) {
	static $x = [ 'wrong' => [], 'was' => [] ];
	return null === $set ? $x : ( $x = $set );
}
add_action( 'template_redirect', function () {
	if ( ! nr_on_help() ) {
		return;
	}
	// এক ক্রেতার জিনিস আরেকজন যেন কোনো cache থেকে না পান
	defined( 'DONOTCACHEPAGE' ) || define( 'DONOTCACHEPAGE', true );
	nocache_headers();
	if ( array_intersect_key( $_GET, [ 'k' => 1 ] ) ) { // phpcs:ignore
		add_filter( 'wp_robots', 'wp_robots_no_robots' );
		header( 'Referrer-Policy: same-origin' );
	}
	if ( isset( $_POST['nr_track'] ) && is_page( nr_page( 'track' ) ) ) { // phpcs:ignore
		nr_track_ask();
	}
}, 5 );
function nr_track_ask() {
	$no    = nr_posted( 'nr_no' );
	$phone = nr_phone( nr_posted( 'nr_phone' ) );
	$was   = [ 'no' => $no, 'phone' => nr_posted( 'nr_phone' ) ];
	$ip    = WC_Geolocation::get_ip_address();
	$wrong = [];
	if ( '' === $no ) {
		$wrong['no'] = nr_t( 'অর্ডার নম্বরটা লিখুন।', 'Please write the order number.' );
	}
	if ( ! $phone ) {
		$wrong['phone'] = nr_t( '১১ সংখ্যার সঠিক মোবাইল নম্বর লিখুন।', 'Please write a correct 11-digit mobile number.' );
	}
	if ( ! $wrong ) {
		$same = strtolower( preg_replace( '/[\s#]+/u', '', nr_ascii( $no ) ) );
		if ( nr_too_many( 'track-ip', $ip, 40, HOUR_IN_SECONDS ) || nr_too_many( 'track-no', $same, 10, HOUR_IN_SECONDS ) ) {
			$wrong['all'] = nr_t( 'অনেকবার চেষ্টা হয়েছে। এক ঘণ্টা পরে দেখুন, বা WhatsApp করুন।', 'Too many tries. Please come back in an hour, or message us on WhatsApp.' );
		} else {
			$o = nr_find_order( $no );
			if ( $o && nr_phone( $o->get_billing_phone() ) === $phone ) {
				wp_safe_redirect( nr_track_url( $o ) );
				exit;
			}
			nr_too_many( 'track-ip', $ip, 40, HOUR_IN_SECONDS, true );
			nr_too_many( 'track-no', $same, 10, HOUR_IN_SECONDS, true );
			$wrong['all'] = nr_t( 'এই অর্ডার নম্বর আর মোবাইল নম্বর মেলেনি। দুটোই একবার দেখে নিন।', 'This order number and mobile number do not match. Please check both.' );
		}
	}
	nr_help( [ 'wrong' => $wrong, 'was' => $was ] );
}

/* ── আঁকা ── */
/** লেখার একটা ঘর, ভুল থাকলে সেটা নিচে। */
function nr_ask_field( $k, $label, $attrs, $x, $area = false ) {
	$bad  = $x['wrong'][ $k ] ?? '';
	$was  = (string) ( $x['was'][ $k ] ?? '' );
	$with = "id=\"nr_$k\" name=\"nr_$k\" $attrs" . ( $bad ? " aria-invalid=\"true\" aria-describedby=\"bad-$k\"" : '' );
	return "<div class=\"field\"><label for=\"nr_$k\">$label</label>" . ( $area ? "<textarea $with>" . esc_textarea( $was ) . '</textarea>' : "<input $with value=\"" . esc_attr( $was ) . '">' )
		. ( $bad ? "<p class=\"err\" id=\"bad-$k\">" . esc_html( $bad ) . '</p>' : '' ) . '</div>';
}
/** অর্ডারের পুরো কার্ড: সিঁড়ি, পণ্য, আর কিছু ঠিক না থাকলে কী করবেন। */
function nr_track_card( $order ) {
	$no    = nr_digits( ltrim( (string) $order->get_order_number(), '#' ) );
	$items = '';
	foreach ( $order->get_items() as $i ) {
		$items .= '<li><span>' . wp_strip_all_tags( apply_filters( 'woocommerce_order_item_name', esc_html( $i->get_name() ), $i, false ) ) . '</span><b>× ' . nr_bn( $i->get_quantity() ) . '</b></li>';
	}
	$ask   = nr_page( 'complaint' ) ? '<a class="btn btn-line" href="' . esc_url( nr_track_url( $order, 'complaint' ) ) . '">' . nr_t( 'সমস্যা জানান', 'Report a problem' ) . '</a>' : '';
	$heard = function_exists( 'nr_order_complaints' ) ? nr_complaints_html( nr_order_complaints( $order ) ) : '';
	return '<section class="track-card">' . nr_steps_html( $order )
		. "<div class=\"track-more\"><ul class=\"track-items\">$items<li><span>" . nr_t( 'মোট', 'Total' ) . '</span><b>' . wp_kses_post( $order->get_formatted_order_total() ) . '</b></li></ul>' . $heard
		. '<div class="acts"><a class="btn btn-main" href="' . esc_url( nr_wa( nr_t( "আসসালামু আলাইকুম, আমার অর্ডার নম্বর {$no}। এটা এখন কোথায়?", "Assalamu alaikum, my order number is $no. Where is it now?" ) ) ) . '">' . nr_known( 'wa' ) . nr_t( 'জিজ্ঞেস করুন', 'Ask us' ) . "</a>$ask</div></div></section>";
}
/** লগইন করা থাকলে নিজের শেষ অর্ডারগুলো, না থাকলে এই ফোনে জমা থাকাগুলো (app.js বসায়)। */
function nr_my_orders( $now = null ) {
	$li = '';
	foreach ( is_user_logged_in() ? wc_get_orders( [ 'customer_id' => get_current_user_id(), 'limit' => 5, 'type' => 'shop_order' ] ) : [] as $o ) {
		if ( ! $now || $o->get_id() !== $now->get_id() ) {
			$no  = nr_digits( ltrim( (string) $o->get_order_number(), '#' ) );
			$li .= '<li><a href="' . esc_url( nr_track_url( $o ) ) . '">' . nr_t( "অর্ডার $no", "Order $no" ) . nr_icon( 'right' ) . '</a></li>';
		}
	}
	return '<section class="mine" data-kept="ord"' . ( $now ? ' data-now="' . esc_attr( ltrim( (string) $now->get_order_number(), '#' ) ) . '"' : '' ) . ( $li ? '' : ' hidden' ) . '><h2>' . ( $now ? nr_t( 'আপনার অন্য অর্ডার', 'Your other orders' ) : nr_t( 'আপনার অর্ডার', 'Your orders' ) ) . "</h2><ul>$li</ul></section>";
}

/* ── ধন্যবাদের পাতা, অ্যাকাউন্ট আর ই-মেইলে ── */
/** এই ফোনে মনে রাখার জন্য, যাতে পরে নম্বর লিখতে না হয়। */
function nr_track_keep( $order ) {
	return nr_page( 'track' ) ? '<span hidden data-keep="' . esc_attr( ltrim( (string) $order->get_order_number(), '#' ) ) . '" data-key="' . esc_attr( nr_track_key( $order ) ) . '"></span>' : '';
}
add_action( 'woocommerce_view_order', function ( $id ) {
	$order = wc_get_order( $id );
	echo $order ? '<div class="track-card">' . nr_steps_html( $order ) . ( nr_page( 'complaint' ) ? '<p><a href="' . esc_url( nr_track_url( $order, 'complaint' ) ) . '">' . nr_t( 'এই অর্ডারে সমস্যা? জানান', 'A problem with this order? Tell us' ) . '</a></p>' : '' ) . '</div>' : ''; // phpcs:ignore
}, 5 );
add_action( 'woocommerce_email_after_order_table', function ( $order, $admin, $plain ) {
	$url = $admin || ! $order instanceof WC_Order || $order->has_status( [ 'cancelled', 'refunded', 'failed' ] ) ? '' : nr_track_url( $order );
	if ( $url ) {
		echo $plain ? "\nঅর্ডার কোথায় আছে দেখুন: " . esc_url_raw( $url ) . "\n" : '<p><a href="' . esc_url( $url ) . '">অর্ডার কোথায় আছে দেখুন</a></p>'; // phpcs:ignore
	}
}, 20, 3 );

/* ── দোকানদারের জন্য ── */
if ( ! is_admin() ) {
	return;
}
function nr_step_names() {
	return [ '' => 'অর্ডার পেয়েছি', 'sure' => 'নিশ্চিত, প্যাকেট করছি', 'sent' => 'কুরিয়ারে দিয়েছি', 'done' => 'পৌঁছে গেছে (Completed)' ];
}
add_action( 'add_meta_boxes', function () {
	foreach ( array_unique( [ 'shop_order', wc_get_page_screen_id( 'shop-order' ) ] ) as $screen ) {
		add_meta_box( 'nr_track', 'ট্র্যাকিং: ক্রেতা যা দেখেন', 'nr_track_box', $screen, 'side', 'high' );
	}
} );
function nr_track_box( $post ) {
	$order = $post instanceof WC_Order ? $post : wc_get_order( $post->ID );
	if ( ! $order || 'auto-draft' === $order->get_status() ) {
		echo '<p>অর্ডারটা একবার সেভ করলে এখানে ধাপ বদলানো যাবে।</p>';
		return;
	}
	if ( $order->has_status( [ 'cancelled', 'refunded', 'failed' ] ) ) {
		echo wp_kses_post( nr_steps_html( $order ) );
		return;
	}
	$step = nr_step( $order );
	echo '<input type="hidden" name="nr_step_was" value="' . esc_attr( $step ) . '"><p><label for="nr_step"><b>এখন কোন ধাপে</b></label><br><select id="nr_step" name="nr_step" style="width:100%">';
	foreach ( nr_step_names() as $k => $name ) {
		echo '<option value="' . esc_attr( $k ) . '"' . selected( $k, $step, false ) . '>' . esc_html( $name ) . '</option>';
	}
	echo '</select></p><p><label for="nr_courier"><b>কুরিয়ার</b></label><br><input id="nr_courier" name="nr_courier" list="nr_couriers" style="width:100%" autocomplete="off" value="' . esc_attr( $order->get_meta( '_nr_courier' ) ) . '"><datalist id="nr_couriers">';
	foreach ( [ 'Steadfast', 'Pathao', 'RedX', 'Sundarban', 'SA Paribahan', 'Paperfly', 'eCourier' ] as $c ) {
		echo '<option value="' . esc_attr( $c ) . '">';
	}
	echo '</datalist></p><p><label for="nr_code"><b>ট্র্যাকিং কোড বা লিংক</b></label><br><input id="nr_code" name="nr_code" style="width:100%" autocomplete="off" value="' . esc_attr( $order->get_meta( '_nr_code' ) ) . '"></p><p class="description">লিখে উপরের Update চাপুন। পুরো লিংক দিলে ক্রেতা চেপে কুরিয়ারের পেজে যেতে পারেন।</p>';
	$url = nr_track_url( $order );
	if ( ! $url ) {
		echo '<p class="description">ট্র্যাকের পেজটা নেই: <a href="' . esc_url( admin_url( 'themes.php?page=nooriyah' ) ) . '">NOORIYAH সেটআপ</a> থেকে তৈরি করুন।</p>';
		return;
	}
	$phone = nr_phone( $order->get_billing_phone() );
	$no    = nr_digits( ltrim( (string) $order->get_order_number(), '#' ) );
	list( $by, $code ) = nr_courier( $order );
	$news  = [
		''     => "আপনার অর্ডার $no পেয়েছি।",
		'sure' => "আপনার অর্ডার $no নিশ্চিত হয়েছে, প্যাকেট করছি।",
		'sent' => nr_order_is_pickup( $order ) ? "আপনার অর্ডার $no দোকানে তৈরি আছে, এসে নিয়ে যেতে পারেন।" : "আপনার অর্ডার $no কুরিয়ারে দিয়েছি" . ( $by || $code ? ' (' . implode( ', ', array_filter( [ $by, $code ] ) ) . ')' : '' ) . '।',
		'done' => "আপনার অর্ডার $no পৌঁছে গেছে। কিছু ঠিক না থাকলে জানাবেন।",
	][ $step ];
	echo '<p>' . ( $phone ? '<a class="button button-primary" target="_blank" rel="noopener" href="' . esc_attr( "https://wa.me/88$phone?text=" . rawurlencode( "আসসালামু আলাইকুম, NOORIYAH থেকে বলছি। $news\nঅর্ডার কোথায় আছে দেখুন: $url" ) ) . '">ক্রেতাকে WhatsApp-এ জানান</a> ' : '' ) . '<a class="button" target="_blank" href="' . esc_url( $url ) . '">ক্রেতা যা দেখেন</a></p>'; // phpcs:ignore
	$list = nr_order_complaints( $order );
	foreach ( $list as $c ) {
		echo '<p><a href="' . esc_url( get_edit_post_link( $c ) ) . '"><b>অভিযোগ ' . esc_html( nr_digits( $c->ID ) ) . '</b></a>: ' . esc_html( nr_states()[ nr_state( $c ) ] ) . '</p>';
	}
}
// nonce আর অনুমতি WooCommerce আগেই দেখে নেয়। তার নিজের সেভ (priority 40) শেষ হলে তারপর
add_action( 'woocommerce_process_shop_order_meta', function ( $id ) {
	// phpcs:disable WordPress.Security
	$order = isset( $_POST['nr_step'], $_POST['nr_step_was'] ) ? wc_get_order( $id ) : null;
	if ( ! $order ) {
		return;
	}
	foreach ( [ 'courier', 'code' ] as $k ) {
		$v = nr_posted( "nr_$k" );
		'' === $v ? $order->delete_meta_data( "_nr_$k" ) : $order->update_meta_data( "_nr_$k", mb_substr( $v, 0, 300 ) );
	}
	$order->save_meta_data();
	$to = nr_posted( 'nr_step' );
	// না বদলালে হাত দিই না, নইলে Woo-র নিজের ঘরে অবস্থা বদলালে সেটা উল্টে যেত
	if ( nr_posted( 'nr_step_was' ) !== $to && isset( NR_STEPS[ $to ] ) ) {
		nr_set_step( $order, $to );
	}
	// phpcs:enable
}, 60 );
foreach ( [ 'woocommerce_page_wc-orders', 'edit-shop_order' ] as $nr_screen ) {
	add_filter( "bulk_actions-$nr_screen", function ( $a ) {
		return $a + [ 'nr_sure' => 'ট্র্যাকিং: নিশ্চিত, প্যাকেট করছি', 'nr_sent' => 'ট্র্যাকিং: কুরিয়ারে দিয়েছি' ];
	}, 30 );
	add_filter( "handle_bulk_actions-$nr_screen", function ( $back, $do, $ids ) {
		if ( in_array( $do, [ 'nr_sure', 'nr_sent' ], true ) && current_user_can( 'edit_shop_orders' ) ) {
			foreach ( array_filter( array_map( 'wc_get_order', array_map( 'absint', (array) $ids ) ) ) as $order ) {
				if ( $order instanceof WC_Order && ! $order->has_status( 'completed' ) ) {
					nr_set_step( $order, substr( $do, 3 ) );
				}
			}
		}
		return $back;
	}, 10, 3 );
}
