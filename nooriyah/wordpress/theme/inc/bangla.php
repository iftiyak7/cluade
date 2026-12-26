<?php
/** ক্রেতা যা দেখেন তা তার ভাষায়: WooCommerce-এর লেখা আর দামের সংখ্যা। admin-এ সব আগের মতো ইংরেজিতেই থাকে। */
defined( 'ABSPATH' ) || exit;

/** এখন ক্রেতার পেজ তৈরি হচ্ছে কি না (admin, app আর ই-মেইল নয়)। */
function nr_front() {
	if ( ( is_admin() && ! wp_doing_ajax() ) || wp_doing_cron() || ( defined( 'REST_REQUEST' ) && REST_REQUEST ) || ( defined( 'WP_CLI' ) && WP_CLI ) ) {
		return false;
	}
	return did_action( 'woocommerce_email_header' ) <= did_action( 'woocommerce_email_footer' );
}

add_filter( 'formatted_woocommerce_price', function ( $text, $price, $decimals, $dot, $comma, $original ) {
	return nr_front() ? nr_bn( abs( (float) $original ) ) : $text;
}, 20, 6 );
add_filter( 'woocommerce_price_format', function ( $f ) {
	return nr_front() ? '%1$s%2$s' : $f;
}, 20 );
add_filter( 'woocommerce_currency_symbol', function ( $s, $code ) {
	return 'BDT' === $code && nr_front() ? '৳' : $s;
}, 20, 2 );
add_filter( 'woocommerce_checkout_cart_item_quantity', 'nr_bn_quantity', 20, 3 );
function nr_bn_quantity( $html, $line, $key ) { // phpcs:ignore
	return ' <strong class="product-quantity">× ' . nr_bn( $line['quantity'] ) . '</strong>';
}
add_filter( 'woocommerce_order_item_quantity_html', function ( $html, $line ) {
	return nr_front() ? ' <strong class="product-quantity">× ' . nr_bn( $line->get_quantity() ) . '</strong>' : $html;
}, 20, 2 );

add_filter( 'gettext_woocommerce', function ( $text, $source ) {
	static $words = null;
	// অন্য অনুবাদ চালু থাকলে সেটাই থাকে
	if ( $text !== $source || ! nr_front() ) {
		return $text;
	}
	$words = $words ?? nr_words();
	if ( 'Shipping to %s.' === $source && ! nr_has_zones() ) {
		return '';
	}
	return $words[ $source ] ?? $text;
}, 20, 2 );
add_filter( 'ngettext_woocommerce', function ( $text, $one, $many ) {
	if ( nr_en() ) {
		return $text;
	}
	$words = [
		'%s has been added to your cart.'   => '%s ব্যাগে রাখা হয়েছে।',
		'%s have been added to your cart.'  => '%s ব্যাগে রাখা হয়েছে।',
		'%1$s for %2$s item'                => '%1$s, %2$sটি পণ্য',
		'%1$s for %2$s items'               => '%1$s, %2$sটি পণ্য',
	];
	return nr_front() ? ( $words[ $text ] ?? $text ) : $text;
}, 20, 3 );

function nr_words() {
	if ( nr_en() ) {
		// English পেজে WooCommerce-এর নিজের লেখাই থাকে, শুধু এই কয়টা দোকানের বাকি পেজের সাথে মেলানো
		return [
			'Billing details' => 'Where should we send it?', 'Billing &amp; Shipping' => 'Where should we send it?', 'Additional information' => 'Anything to add?', 'Billing %s' => '%s', 'Shipping %s' => '%s', 'Billing address' => 'Delivery address', 'Shipping address' => 'Delivery address',
			'Shipping' => 'Delivery', 'Shipment' => 'Delivery', 'Shipping:' => 'Delivery:', 'Free!' => 'Free', 'Cart totals' => 'Summary', 'Proceed to checkout' => 'Go to checkout', '&ldquo;%s&rdquo;' => '%s', 'Description' => 'Details', 'Sale!' => 'Sale', 'Thank you. Your order has been received.' => 'Thank you. We have received your order.',
			'Shipping options will be updated during checkout.' => 'The final charge shows at checkout.', 'Shipping costs are calculated during checkout.' => 'The delivery charge shows at checkout.', 'Enter your address to view shipping options.' => 'Write your address to see the delivery charge.',
		];
	}
	return [
		// ব্যাগ
		'Add to cart' => 'ব্যাগে রাখুন', 'Cart' => 'ব্যাগ', 'View cart' => 'ব্যাগ দেখুন', 'Product' => 'পণ্য', 'Price' => 'দাম', 'Quantity' => 'কয়টি', 'Subtotal' => 'পণ্যের দাম', 'Subtotal:' => 'পণ্যের দাম:', 'Total' => 'মোট', 'Total:' => 'মোট:',
		'Cart totals' => 'হিসাব', 'Update cart' => 'ব্যাগ আপডেট করুন', 'Cart updated.' => 'ব্যাগ আপডেট হয়েছে।', 'Remove %s from cart' => '%s বাদ দিন', 'Remove item' => 'বাদ দিন', '%s removed.' => '%s বাদ দেওয়া হয়েছে।', 'Undo?' => 'ফিরিয়ে আনুন', '%s quantity' => '%s কয়টি', 'Product quantity' => 'কয়টি', '&ldquo;%s&rdquo;' => '%s',
		'Proceed to checkout' => 'অর্ডার করুন', 'Your cart is currently empty.' => 'ব্যাগ এখন খালি।', 'Return to shop' => 'দোকানে যান', 'Continue shopping' => 'আরও দেখুন', 'No products in the cart.' => 'ব্যাগ এখন খালি।',
		'Coupon code' => 'কুপন কোড', 'Coupon:' => 'কুপন:', 'Coupon: %s' => 'কুপন: %s', 'Apply coupon' => 'কুপন দিন', 'Have a coupon?' => 'কুপন আছে?', 'Click here to enter your code' => 'এখানে লিখুন', 'Enter your coupon code' => 'কুপন কোড লিখুন', '[Remove]' => 'বাদ দিন',
		'If you have a coupon code, please apply it below.' => 'কুপন কোড থাকলে নিচে লিখুন।', 'Coupon code applied successfully.' => 'কুপন কাজ করেছে।', 'Coupon code removed successfully.' => 'কুপন বাদ দেওয়া হয়েছে।', 'Please enter a coupon code.' => 'কুপন কোড লিখুন।',
		'Coupon "%s" does not exist!' => '"%s" নামে কোনো কুপন নেই।', 'Coupon "%s" cannot be applied because it does not exist.' => '"%s" নামে কোনো কুপন নেই।', 'Coupon "%s" has expired.' => '"%s" কুপনের মেয়াদ শেষ।', 'Coupon code "%s" already applied!' => '"%s" কুপন আগেই দেওয়া হয়েছে।',
		// ডেলিভারি
		'Shipping' => 'ডেলিভারি', 'Shipment' => 'ডেলিভারি', 'Shipping:' => 'ডেলিভারি:', 'Free!' => 'ফ্রি', 'Shipping to %s.' => '%s', 'Change address' => 'ঠিকানা বদলান', 'Calculate shipping' => 'ডেলিভারি চার্জ দেখুন', 'Shipping options will be updated during checkout.' => 'চূড়ান্ত চার্জ অর্ডারের সময় দেখাবে।', 'Shipping costs are calculated during checkout.' => 'ডেলিভারি চার্জ অর্ডারের সময় দেখাবে।', 'Enter your address to view shipping options.' => 'ঠিকানা লিখলে ডেলিভারি চার্জ দেখাবে।',
		'No shipping method has been selected. Please double check your address, or contact us if you need any help.' => 'ডেলিভারি কোথায় হবে বেছে নিন।', 'There are no shipping options available. Please ensure that your address has been entered correctly, or contact us if you need any help.' => 'এই ঠিকানায় ডেলিভারির ব্যবস্থা পেলাম না। আমাদের ফোন করুন।',
		// চেকআউট
		'Billing details' => 'কোথায় পাঠাব?', 'Billing &amp; Shipping' => 'কোথায় পাঠাব?', 'Additional information' => 'আর কিছু', 'Your order' => 'আপনার অর্ডার', 'Order notes' => 'কিছু বলার থাকলে', '(optional)' => '(না দিলেও চলে)', 'optional' => 'না দিলেও চলে', 'privacy policy' => 'গোপনীয়তা', 'terms and conditions' => 'শর্তাবলী', 'via %s' => '(%s)', 'required' => 'লাগবে', 'Place order' => 'অর্ডার নিশ্চিত করুন', 'Returning customer?' => 'আগে অ্যাকাউন্ট খুলেছেন?', 'Click here to login' => 'লগইন করুন',
		'If you have shopped with us before, please enter your details below. If you are a new customer, please proceed to the Billing section.' => 'অ্যাকাউন্ট থাকলে লগইন করুন। না থাকলেও নিচে অর্ডার দেওয়া যায়।', 'Create an account?' => 'অ্যাকাউন্টও খুলতে চাই', 'Ship to a different address?' => 'অন্য ঠিকানায় পাঠাতে চান?',
		'%s is a required field.' => '%s লিখুন।', '%s is a required field' => '%s লিখুন', 'Billing %s' => '%s', 'Shipping %s' => '%s', '%s is not a valid phone number.' => '%s ঠিক নেই, আবার দেখুন।', '%s is not a valid email address.' => '%s ঠিক নেই, আবার দেখুন।', 'Please enter an address to continue.' => 'ঠিকানা লিখুন।', 'Invalid payment method.' => 'কীভাবে টাকা দেবেন বেছে নিন।', 'Please read and accept the terms and conditions to proceed with your order.' => 'অর্ডার দিতে শর্তগুলোতে টিক দিন।', 'We were unable to process your order, please try again.' => 'অর্ডারটা নেওয়া গেল না, আবার চেষ্টা করুন।',
		'Sorry, your session has expired. <a href="%s" class="wc-backward">Return to shop</a>' => 'অনেকক্ষণ হয়ে গেছে, ব্যাগ খালি হয়ে গেছে। <a href="%s" class="wc-backward">দোকানে যান</a>',
		// ধন্যবাদ আর অর্ডারের বিবরণ
		'Thank you. Your order has been received.' => 'ধন্যবাদ। আপনার অর্ডার পেয়েছি।', 'Order number:' => 'অর্ডার নম্বর', 'Date:' => 'তারিখ', 'Email:' => 'ই-মেইল', 'Payment method:' => 'কীভাবে টাকা দেবেন', 'Order details' => 'অর্ডারে যা আছে', 'Billing address' => 'ডেলিভারির ঠিকানা', 'Shipping address' => 'ডেলিভারির ঠিকানা', 'Note:' => 'নোট:', 'Order again' => 'আবার অর্ডার করুন',
		// পণ্য
		'Description' => 'বিস্তারিত', 'Out of stock' => 'স্টকে নেই', 'In stock' => 'স্টকে আছে', 'Read more' => 'বিস্তারিত', 'Select options' => 'সাইজ বেছে নিন', 'Choose an option' => 'বেছে নিন', 'Clear' => 'মুছুন', 'Sale!' => 'ছাড়', 'Please choose product options&hellip;' => 'আগে সাইজ বেছে নিন।', 'Please choose product options for %1$s.' => 'আগে সাইজ বেছে নিন।', 'This product is currently out of stock and unavailable.' => 'এখন স্টকে নেই।',
		'You cannot add &quot;%s&quot; to the cart because the product is out of stock.' => '%s এখন স্টকে নেই।', 'You cannot add that amount of &quot;%1$s&quot; to the cart because there is not enough stock (%2$s remaining).' => '%1$s এতটা স্টকে নেই, আছে %2$sটা।', 'You cannot add that amount to the cart &mdash; we have %1$s in stock and you already have %2$s in your cart.' => 'স্টকে আছে %1$sটা, আপনার ব্যাগে আগেই %2$sটা আছে।', 'You can only have 1 %s in your cart.' => '%s একটাই নেওয়া যায়।', 'You cannot add another "%s" to your cart.' => '%s একটাই নেওয়া যায়।',
		'Sorry, "%s" is not in stock. Please edit your cart and try again. We apologize for any inconvenience caused.' => 'দুঃখিত, %s এইমাত্র স্টক থেকে শেষ হয়ে গেছে। ব্যাগ থেকে বাদ দিয়ে আবার চেষ্টা করুন।', 'Sorry, we do not have enough "%1$s" in stock to fulfill your order (%2$s available). We apologize for any inconvenience caused.' => 'দুঃখিত, %1$s এতটা স্টকে নেই, আছে %2$sটা। ব্যাগে কমিয়ে আবার চেষ্টা করুন।', 'An item which is no longer available was removed from your cart.' => 'একটা পণ্য এখন আর নেই, তাই ব্যাগ থেকে বাদ গেছে।',
		// অ্যাকাউন্ট
		'Hello %1$s (not %1$s? <a href="%2$s">Log out</a>)' => 'আসসালামু আলাইকুম, %1$s। <a href="%2$s">লগ আউট</a>',
		'Lost your password? Please enter your username or email address. You will receive a link to create a new password via email.' => 'যে মোবাইল নম্বর বা ই-মেইলে অ্যাকাউন্ট খুলেছেন সেটা লিখুন। নতুন পাসওয়ার্ড দেওয়ার লিংক ই-মেইলে পাঠাব।',
		'Order #%1$s was placed on %2$s and is currently %3$s.' => 'অর্ডার %1$s, দিয়েছেন %2$s। এখন: %3$s।',
		'Account details changed successfully.' => 'আপনার তথ্য সেভ হয়েছে।',
		'Display name' => 'যে নামে দেখাবে',
		'This will be how your name will be displayed in the account section and in reviews' => 'অ্যাকাউন্টে আর রিভিউতে এই নামটা দেখা যায়।',
		'Password change' => 'পাসওয়ার্ড বদলানো',
		'Current password (leave blank to leave unchanged)' => 'এখনকার পাসওয়ার্ড (না বদলালে খালি রাখুন)',
		'New password (leave blank to leave unchanged)' => 'নতুন পাসওয়ার্ড (না বদলালে খালি রাখুন)',
		'Confirm new password' => 'নতুন পাসওয়ার্ড আরেকবার',
		'Required' => 'লাগবে',
		'Password reset email has been sent.' => 'পাসওয়ার্ড বদলের ই-মেইল পাঠানো হয়েছে।',
		'Invalid username or email.' => 'এই নম্বর বা ই-মেইলে কোনো অ্যাকাউন্ট নেই।',
		'Your current password is incorrect.' => 'এখনকার পাসওয়ার্ডটা ঠিক হয়নি।',
		'New passwords do not match.' => 'নতুন পাসওয়ার্ড দুটো এক হয়নি।',
		'Please fill out all password fields.' => 'পাসওয়ার্ডের সব ঘর পূরণ করুন।',
		'Please enter your current password.' => 'এখনকার পাসওয়ার্ডটা লিখুন।',
		'Are you sure you want to log out? <a href="%s">Confirm and log out</a>' => 'লগ আউট করবেন? <a href="%s">হ্যাঁ, লগ আউট করুন</a>',
		'From your account dashboard you can view your <a href="%1$s">recent orders</a>, manage your <a href="%2$s">shipping and billing addresses</a>, and <a href="%3$s">edit your password and account details</a>.' => 'এখানে আপনার <a href="%1$s">অর্ডার</a> দেখতে আর <a href="%3$s">নাম ও পাসওয়ার্ড</a> বদলাতে পারবেন।',
		'From your account dashboard you can view your <a href="%1$s">recent orders</a>, manage your <a href="%2$s">billing address</a>, and <a href="%3$s">edit your password and account details</a>.' => 'এখানে আপনার <a href="%1$s">অর্ডার</a> দেখতে আর <a href="%3$s">নাম ও পাসওয়ার্ড</a> বদলাতে পারবেন।',
		'Login' => 'লগইন', 'Log in' => 'লগইন করুন', 'Register' => 'অ্যাকাউন্ট খুলুন', 'Username or email address' => 'মোবাইল নম্বর বা ই-মেইল', 'Username or email' => 'মোবাইল নম্বর বা ই-মেইল', 'Email address' => 'ই-মেইল', 'Password' => 'পাসওয়ার্ড', 'Remember me' => 'মনে রাখুন', 'Lost your password?' => 'পাসওয়ার্ড ভুলে গেছেন?', 'Reset password' => 'নতুন পাসওয়ার্ড নিন', 'Dashboard' => 'শুরু', 'Orders' => 'অর্ডার', 'Downloads' => 'ডাউনলোড', 'Addresses' => 'ঠিকানা', 'Address' => 'ঠিকানা', 'Account details' => 'আমার তথ্য', 'Log out' => 'লগ আউট', 'Order' => 'অর্ডার', 'Date' => 'তারিখ', 'Status' => 'অবস্থা', 'Actions' => 'কাজ', 'View' => 'দেখুন', 'No order has been made yet.' => 'এখনো কোনো অর্ডার নেই।', 'Browse products' => 'দোকানে যান', 'Save changes' => 'সেভ করুন', 'Save address' => 'ঠিকানা সেভ করুন', 'First name' => 'নাম', 'Last name' => 'নামের শেষ অংশ', 'Phone' => 'মোবাইল নম্বর',
		// অর্ডারের অবস্থা
		'Pending payment' => 'টাকা বাকি', 'Processing' => 'তৈরি হচ্ছে', 'On hold' => 'অপেক্ষায়', 'Completed' => 'পৌঁছে গেছে', 'Cancelled' => 'বাতিল', 'Refunded' => 'টাকা ফেরত', 'Failed' => 'হয়নি',
		// অর্ডার খোঁজা
		'Order ID' => 'অর্ডার নম্বর', 'Billing email' => 'ই-মেইল', 'Track' => 'খুঁজুন',
	];
}
add_filter( 'gettext_with_context_woocommerce', function ( $text, $source ) {
	return $text === $source && nr_front() ? ( nr_words()[ $source ] ?? $text ) : $text;
}, 20, 2 );
/** WooCommerce-এর শুরুর ইংরেজি লেখাগুলো, admin-এ না বদলালে বাংলায়। অর্ডারে যা জমা হয় তা আগের মতোই থাকে। */
function nr_pay_name( $t ) {
	return nr_front() && 'Cash on delivery' === $t && ! did_action( 'woocommerce_before_checkout_process' ) ? 'হাতে পেয়ে টাকা দিন' : $t;
}
add_filter( 'woocommerce_gateway_title', 'nr_pay_name', 20 );
add_filter( 'woocommerce_order_get_payment_method_title', 'nr_pay_name', 20 );
add_filter( 'woocommerce_gateway_description', function ( $t ) {
	return nr_front() && 'Pay with cash upon delivery.' === trim( (string) $t ) ? 'ক্যাশ অন ডেলিভারি। আগে কোনো টাকা দিতে হয় না।' : $t;
}, 20 );
add_filter( 'woocommerce_get_privacy_policy_text', function ( $t ) {
	return nr_front() && 0 === strpos( $t, 'Your personal data will be used to' ) ? 'অর্ডার পৌঁছে দিতে আপনার নাম, নম্বর আর ঠিকানা লাগে। এই তথ্য কীভাবে রাখি তা পড়ুন: [privacy_policy]।' : $t;
}, 20 );
add_filter( 'woocommerce_date_format', function ( $f ) {
	return nr_front() ? 'd/m/Y' : $f;
} );
add_filter( 'woocommerce_countries_shipping_to_prefix', function ( $t ) {
	return nr_front() ? '' : $t;
} );
