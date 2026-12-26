<?php
/**
 * মোবাইল নম্বর আর পাসওয়ার্ড দিয়ে অ্যাকাউন্ট।
 * WooCommerce অ্যাকাউন্ট খুলতে ই-মেইল চায়, অনেক ক্রেতার তা নেই। এখানে নম্বরটাই লগইনের নাম, ই-মেইল ইচ্ছা হলে।
 * অ্যাকাউন্ট ছাড়া অর্ডার আগের মতোই চলে। পাসওয়ার্ড ভুলে গেলে আর ই-মেইল না থাকলে দোকান থেকে Users > Edit-এ নতুন দেওয়া যায়।
 */
defined( 'ABSPATH' ) || exit;

const NR_PASS_MIN = 6;

/** "+৮৮০ ১৭১১-...", "8801711...", "1711..." সব থেকে 01XXXXXXXXX। ঠিক নম্বর না হলে ফাঁকা। */
function nr_phone( $s ) {
	$d = preg_replace( '/\D/', '', nr_ascii( (string) $s ) );
	$d = preg_replace( '/^(?:00)?88(?=01)/', '', $d );
	$d = 10 === strlen( $d ) && '1' === $d[0] ? "0$d" : $d;
	return preg_match( '/^01[3-9]\d{8}$/', $d ) ? $d : '';
}
/** নতুন অ্যাকাউন্ট খোলার ফর্ম দেখানো হয় কি না। */
function nr_can_join() {
	return nr_points()['on'] || 'yes' === get_option( 'woocommerce_enable_myaccount_registration' );
}
function nr_account_url( $back = '' ) {
	$url = wc_get_page_permalink( 'myaccount' );
	return $back ? add_query_arg( 'back', $back, $url ) : $url;
}

/** নতুন অ্যাকাউন্ট। হলে user-এর নম্বর, না হলে WP_Error। */
function nr_join( $name, $phone, $pass, $email = '' ) {
	$login = nr_phone( $phone );
	$wrong = '';
	if ( '' === trim( $name ) ) {
		$wrong = nr_t( 'আপনার নাম লিখুন।', 'Please write your name.' );
	} elseif ( ! $login ) {
		$wrong = nr_t( '১১ সংখ্যার সঠিক মোবাইল নম্বর লিখুন।', 'Please write a correct 11-digit mobile number.' );
	} elseif ( mb_strlen( $pass ) < NR_PASS_MIN ) {
		$wrong = nr_t( 'পাসওয়ার্ড কমপক্ষে ' . nr_bn( NR_PASS_MIN ) . ' অক্ষরের দিন।', 'Use a password of at least ' . NR_PASS_MIN . ' characters.' );
	} elseif ( username_exists( $login ) ) {
		$wrong = nr_t( 'এই নম্বরে আগেই অ্যাকাউন্ট আছে। লগইন করুন।', 'This number already has an account. Please log in.' );
	} elseif ( $email && ! is_email( $email ) ) {
		$wrong = nr_t( 'ই-মেইলটা ঠিক নেই। না থাকলে ঘরটা খালি রাখুন।', 'This email is not right. Leave it empty if you have none.' );
	} elseif ( $email && email_exists( $email ) ) {
		$wrong = nr_t( 'এই ই-মেইলে আগেই অ্যাকাউন্ট আছে। লগইন করুন।', 'This email already has an account. Please log in.' );
	}
	if ( $wrong ) {
		return new WP_Error( 'nr_join', $wrong );
	}
	$user = apply_filters( 'woocommerce_new_customer_data', [
		'user_login'    => $login,
		'user_pass'     => $pass,
		'user_email'    => $email,
		'role'          => 'customer',
		'display_name'  => $name,
		'nickname'      => $name,
		'first_name'    => $name,
		// না দিলে WordPress এখানে মোবাইল নম্বরটাই বসাত, আর সেটা পেজের ঠিকানায় দেখা যেত
		'user_nicename' => 'customer-' . strtolower( wp_generate_password( 10, false ) ),
	] );
	$id = wp_insert_user( $user );
	if ( is_wp_error( $id ) ) {
		return $id;
	}
	update_user_meta( $id, 'billing_first_name', $name );
	update_user_meta( $id, 'billing_phone', $login );
	do_action( 'woocommerce_created_customer', $id, $user, false );
	return $id;
}

// WooCommerce কারও "আগের অর্ডার" খোঁজে ই-মেইল মিলিয়ে। ই-মেইল ছাড়া অ্যাকাউন্টে সেটা ই-মেইল ছাড়া সব অতিথির অর্ডার ধরে ফেলত
add_filter( 'woocommerce_order_query_args', function ( $q ) {
	if ( [ [ 0, '' ] ] === ( $q['customer'] ?? null ) ) {
		$q['customer'] = [ [ 0, 'nobody@example.invalid' ] ];
	}
	return $q;
} );
// অর্ডারে ই-মেইল নেওয়াই হয় না, তাই "ই-মেইল নিশ্চিত করলে আগের অর্ডার পাবেন" কথাটা এখানে খাটে না
add_filter( 'woocommerce_customer_email_verification_should_show_prompt', function ( $on ) {
	return $on && ! nr_simple_checkout();
} );

/* ── অ্যাকাউন্টের পেজ ── */
add_action( 'wp_loaded', function () {
	// phpcs:disable WordPress.Security
	// "+880", বাংলা সংখ্যা বা ফাঁকা দিয়ে লিখলেও পাসওয়ার্ড বদলের পাতায় নম্বরটা চেনা যায়
	if ( isset( $_POST['wc_reset_password'], $_POST['user_login'] ) && is_string( $_POST['user_login'] ) ) {
		$_POST['user_login'] = nr_login_name( wp_unslash( $_POST['user_login'] ) );
	}
	if ( ! isset( $_POST['nr_join_now'] ) || is_user_logged_in() || ! nr_can_join() || ! wp_verify_nonce( (string) ( $_POST['nr-join-nonce'] ?? '' ), 'nr-join' ) ) {
		return;
	}
	$x = array_map( function ( $k ) {
		return is_string( $_POST[ $k ] ?? '' ) ? wp_unslash( $_POST[ $k ] ?? '' ) : '';
	}, [ 'name' => 'nr_name', 'phone' => 'nr_phone', 'pass' => 'nr_pass', 'email' => 'nr_mail' ] );
	// phpcs:enable
	$name  = sanitize_text_field( $x['name'] );
	$email = sanitize_text_field( $x['email'] );
	// captcha-র মতো প্লাগইন এখানেই "না" বলে
	$other = apply_filters( 'woocommerce_process_registration_errors', new WP_Error(), nr_phone( $x['phone'] ), $x['pass'], $email );
	$id    = $other->has_errors() ? $other : nr_join( $name, $x['phone'], $x['pass'], $email );
	if ( is_wp_error( $id ) ) {
		wc_add_notice( $id->get_error_message(), 'error' );
		return;
	}
	wc_set_customer_auth_cookie( $id );
	wc_add_notice( nr_t( 'অ্যাকাউন্ট খোলা হয়েছে।', 'Your account is ready.' ) );
	wp_safe_redirect( nr_after_login() );
	exit;
}, 9 );
/** অর্ডারের মাঝখান থেকে এলে আবার সেখানেই, নইলে অ্যাকাউন্টে। */
function nr_after_login() {
	return 'order' === ( $_REQUEST['back'] ?? '' ) && WC()->cart && ! WC()->cart->is_empty() ? wc_get_checkout_url() : nr_account_url(); // phpcs:ignore
}
function nr_login_name( $s ) {
	return nr_phone( $s ) ?: $s;
}
add_filter( 'woocommerce_login_credentials', function ( $c ) {
	$phone = nr_phone( $c['user_login'] );
	if ( $phone && ! username_exists( $c['user_login'] ) ) {
		$c['user_login'] = $phone;
	}
	return $c;
} );
add_filter( 'woocommerce_login_redirect', function ( $to ) {
	return 'order' === ( $_REQUEST['back'] ?? '' ) ? nr_after_login() : $to; // phpcs:ignore
} );
add_action( 'woocommerce_login_form_end', function () {
	if ( 'order' === ( $_REQUEST['back'] ?? '' ) ) { // phpcs:ignore
		echo '<input type="hidden" name="back" value="order">';
	}
} );
// নিজের ফর্মটাই চলে, তাই WooCommerce-এর ই-মেইলের ফর্ম ক্রেতা দেখেন না। admin-এর সেটিং যেমন আছে তেমনই থাকে।
add_action( 'woocommerce_before_customer_login_form', function () {
	if ( ! nr_can_join() ) {
		return;
	}
	add_filter( 'option_woocommerce_enable_myaccount_registration', 'nr_no' );
	echo '<div class="nr-enter"><div>';
}, 99 );
function nr_no() {
	return 'no';
}
add_action( 'woocommerce_after_customer_login_form', function () {
	if ( ! has_filter( 'option_woocommerce_enable_myaccount_registration', 'nr_no' ) ) {
		return;
	}
	remove_filter( 'option_woocommerce_enable_myaccount_registration', 'nr_no' );
	$was = function ( $k ) {
		return esc_attr( is_string( $_POST[ $k ] ?? '' ) ? wp_unslash( $_POST[ $k ] ?? '' ) : '' ); // phpcs:ignore
	};
	$row = function ( $k, $label, $attrs ) {
		return '<p class="form-row form-row-wide"><label for="' . $k . '">' . $label . '</label><input class="input-text" id="' . $k . '" name="' . $k . '" ' . $attrs . '></p>';
	};
	echo '</div><div><h2>' . nr_t( 'নতুন অ্যাকাউন্ট', 'New account' ) . '</h2><form method="post" class="woocommerce-form woocommerce-form-register register">' . ( nr_points()['on'] ? '<p class="nr-pts-note">' . nr_icon( 'gift' ) . '<span>' . nr_points_rule() . '</span></p>' : '' ) // phpcs:ignore
		. $row( 'nr_name', nr_t( 'আপনার নাম', 'Your name' ), 'type="text" autocomplete="name" required value="' . $was( 'nr_name' ) . '"' ) // phpcs:ignore
		. $row( 'nr_phone', nr_t( 'মোবাইল নম্বর', 'Mobile number' ), 'type="tel" autocomplete="tel" placeholder="01XXXXXXXXX" required value="' . $was( 'nr_phone' ) . '"' ) // phpcs:ignore
		. $row( 'nr_pass', nr_t( 'পাসওয়ার্ড', 'Password' ), 'type="password" autocomplete="new-password" minlength="' . NR_PASS_MIN . '" required' ) // phpcs:ignore
		. $row( 'nr_mail', nr_t( 'ই-মেইল <span class="optional">(থাকলে দিন, পাসওয়ার্ড ভুলে গেলে কাজে লাগবে)</span>', 'Email <span class="optional">(optional, helps if you forget the password)</span>' ), 'type="email" autocomplete="email" value="' . $was( 'nr_mail' ) . '"' ); // phpcs:ignore
	do_action( 'woocommerce_register_form' );
	wp_nonce_field( 'nr-join', 'nr-join-nonce' );
	echo ( 'order' === ( $_REQUEST['back'] ?? '' ) ? '<input type="hidden" name="back" value="order">' : '' ) . '<p class="form-row"><button type="submit" class="button" name="nr_join_now" value="1">' . nr_t( 'অ্যাকাউন্ট খুলুন', 'Open account' ) . '</button></p></form></div></div>'; // phpcs:ignore
}, 1 );
// ই-মেইল আর পদবি ছাড়াও নিজের তথ্য সেভ করা যায়
add_filter( 'woocommerce_save_account_details_required_fields', function ( $f ) {
	unset( $f['account_last_name'] );
	if ( ! wp_get_current_user()->user_email ) {
		unset( $f['account_email'] );
	}
	return $f;
} );
add_filter( 'allow_password_reset', function ( $ok, $id ) {
	$u = get_userdata( $id );
	return true === $ok && $u && ! $u->user_email ? new WP_Error( 'nr_no_mail', nr_t( 'এই অ্যাকাউন্টে ই-মেইল দেওয়া নেই, তাই লিংক পাঠানো যাচ্ছে না। ' . nr_opt( 'phone' ) . ' নম্বরে ফোন বা WhatsApp করুন, নতুন পাসওয়ার্ড দিয়ে দেব।', 'This account has no email, so we cannot send a link. Call or WhatsApp ' . nr_opt( 'phone' ) . ' and we will set a new password.' ) ) : $ok;
}, 20, 2 );
// WordPress ই-মেইল ছাড়া user সেভ করতে দেয় না, তাহলে দোকান থেকে পাসওয়ার্ড বদলানো যেত না
add_action( 'user_profile_update_errors', function ( $errors, $update, $user ) {
	if ( $update && isset( $user->ID ) && '' === trim( (string) ( $_POST['email'] ?? '' ) ) && ! get_userdata( $user->ID )->user_email && nr_phone( get_userdata( $user->ID )->user_login ) ) { // phpcs:ignore
		$errors->remove( 'empty_email' );
		$errors->remove( 'invalid_email' );
	}
}, 10, 3 );

add_filter( 'body_class', function ( $c ) {
	return is_account_page() && is_user_logged_in() && ! wp_get_current_user()->user_email ? array_merge( $c, [ 'nr-no-mail' ] ) : $c;
} );
// দোকানে ডাউনলোডের জিনিস না থাকলে সেই পাতাটা দেখানোর মানে নেই
add_filter( 'woocommerce_account_menu_items', function ( $m ) {
	if ( isset( $m['downloads'] ) && WC()->customer && ! WC()->customer->get_downloadable_products() ) {
		unset( $m['downloads'] );
	}
	// ঠিকানা প্রতি অর্ডারেই মনে থাকে আর সেখানেই বদলানো যায়, আলাদা পাতায় আটটা ঘর লাগে না
	if ( nr_simple_checkout() ) {
		unset( $m['edit-address'] );
	}
	return $m;
} );

/* ── অর্ডারের পেজ: টিক দিলে একই সাথে অ্যাকাউন্ট ── */
/** টিক দেওয়া থাকলে যে অ্যাকাউন্টে অর্ডারটা যাবে: user-এর নম্বর, বা অর্ডার ঠিক থাকলে তখন খুলতে হবে এমন হলে নাম-নম্বর-পাসওয়ার্ড। */
function nr_joining( $set = null ) {
	static $who = null;
	return null === $set ? $who : ( $who = $set );
}
add_action( 'woocommerce_after_checkout_validation', function ( $data, $errors ) {
	nr_joining( [] );
	// phpcs:disable WordPress.Security
	if ( empty( $_POST['nr_join'] ) || is_user_logged_in() || ! nr_points()['on'] || $errors->has_errors() ) {
		return;
	}
	$pass  = is_string( $_POST['nr_pass'] ?? '' ) ? wp_unslash( $_POST['nr_pass'] ?? '' ) : '';
	// phpcs:enable
	$phone = nr_phone( $data['billing_phone'] ?? '' );
	$skip  = nr_t( ' অ্যাকাউন্ট না চাইলে টিকটা তুলে দিন, অর্ডার এমনিই হবে।', ' No account? Untick the box and the order still goes through.' );
	if ( ! $phone || mb_strlen( $pass ) < NR_PASS_MIN ) {
		$errors->add( 'nr_join', ( $phone ? nr_t( 'পয়েন্টের জন্য কমপক্ষে ' . nr_bn( NR_PASS_MIN ) . ' অক্ষরের একটা পাসওয়ার্ড দিন।', 'For points, choose a password of at least ' . NR_PASS_MIN . ' characters.' ) : nr_t( 'অ্যাকাউন্ট খুলতে ১১ সংখ্যার সঠিক মোবাইল নম্বর লাগে।', 'An account needs a correct 11-digit mobile number.' ) ) . $skip );
		return;
	}
	if ( username_exists( $phone ) ) {
		$u = wp_authenticate( $phone, $pass );
		// দোকানের কর্মীদের অ্যাকাউন্টে এখান থেকে ঢোকা যায় না
		if ( is_wp_error( $u ) || user_can( $u, 'edit_posts' ) ) {
			$errors->add( 'nr_join', nr_t( 'এই নম্বরে আগেই অ্যাকাউন্ট আছে, কিন্তু পাসওয়ার্ডটা মিলছে না।', 'This number already has an account, but the password does not match.' ) . $skip );
			return;
		}
		nr_joining( [ 'id' => $u->ID ] );
		return;
	}
	nr_joining( [ 'id' => 0, 'new' => [ trim( ( $data['billing_first_name'] ?? '' ) . ' ' . ( $data['billing_last_name'] ?? '' ) ), $phone, $pass ] ] );
}, 99, 2 );
add_filter( 'woocommerce_checkout_customer_id', function ( $id ) {
	$who = nr_joining();
	if ( $id || ! $who ) {
		return $id;
	}
	nr_joining( [] );
	$new = $who['id'] ?: nr_join( ...$who['new'] );
	if ( is_wp_error( $new ) ) {
		return $id;
	}
	wc_set_customer_auth_cookie( $new );
	WC()->session->set( 'reload_checkout', true );
	return $new;
} );
