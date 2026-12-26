<?php
defined( 'ABSPATH' ) || exit;

const NR_REVIEWS = 12; // হোমে সর্বোচ্চ কয়টা রিভিউ

/** Customizer-এর সব ঘর আর তাদের শুরুর মান। */
function nr_defaults() {
	static $d = null;
	if ( null !== $d ) {
		return $d;
	}
	$s = nr_known( 'site' );
	$d = [
		'phone' => $s['phone'], 'whatsapp' => $s['whatsapp'], 'email' => $s['email'], 'address' => $s['address'], 'hours' => $s['callHours'],
		'facebook' => $s['facebook'], 'instagram' => $s['instagram'], 'map' => $s['map'],
		'charge_in' => 'ফ্রি', 'charge_out' => '৳১১০', 'refund_days' => '10', 'page_home' => false, 'page_cache' => true, 'late_js' => true, 'one_page' => true, 'side_bag' => true, 'side_open' => false, 'simple_checkout' => true, 'english' => true,
		'free_on' => false, 'free_in' => 300, 'free_fee' => '', 'free_out' => 2000,
		'pt_on' => false, 'pt_rate' => 1, 'pt_x' => 1, 'pt_tk' => 1, 'pt_min' => 50,
	];
	$slides = nr_known( 'slides' );
	for ( $i = 1; $i <= 6; $i++ ) {
		$x = $slides[ $i - 1 ] ?? [];
		$d += [ "slide{$i}_heading" => $x['heading'] ?? '', "slide{$i}_text" => $x['text'] ?? '', "slide{$i}_button" => $x['button'] ?? '', "slide{$i}_product" => $x['product'] ?? 0, "slide{$i}_link" => '', "slide{$i}_wide" => '', "slide{$i}_phone" => '' ];
	}
	foreach ( nr_known( 'promos' ) as $i => $x ) {
		$i++;
		$d += [ "promo{$i}_product" => $x['product'], "promo{$i}_heading" => $x['heading'], "promo{$i}_text" => $x['text'], "promo{$i}_image" => '' ];
	}
	for ( $i = 1; $i <= NR_REVIEWS; $i++ ) {
		$x  = nr_known( 'reviews' )[ $i - 1 ] ?? [ 'text' => '', 'who' => '', 'what' => '', 'product' => 0 ];
		$d += [ "review{$i}_text" => $x['text'], "review{$i}_who" => $x['who'], "review{$i}_photo" => '', "review{$i}_what" => $x['what'], "review{$i}_product" => $x['product'] ];
	}
	return $d;
}
function nr_opt( $key ) {
	return get_theme_mod( "nr_$key", nr_defaults()[ $key ] ?? '' );
}

add_action( 'customize_register', function ( $c ) {
	// হোম Elementor-এ আনা হয়ে থাকলে স্লাইড, ব্যানার আর রিভিউ সেখানেই বদলায়, এখানে ঘরগুলো রাখলে ভুল জায়গায় বদলানো হতো
	$built = function_exists( 'nr_built_home' ) && nr_built_home();
	$c->add_panel( 'nr', [ 'title' => 'NOORIYAH', 'priority' => 1, 'description' => $built ? 'দোকানের ফোন, ঠিকানা আর নিয়ম। হোমের স্লাইড, ব্যানার আর রিভিউ এখন <a href="' . esc_url( nr_edit_home_url() ) . '">Elementor-এ</a> বদলান। পণ্যের দাম ও স্টক বদলাতে Products-এ যান।' : 'দোকানের ফোন, হোমের স্লাইড, ছোট ব্যানার আর রিভিউ। পণ্যের দাম ও স্টক বদলাতে Products-এ যান।' ] );
	$add = function ( $section, $key, $label, $type = 'text', $note = '' ) use ( $c ) {
		$clean = [ 'text' => 'sanitize_text_field', 'textarea' => 'sanitize_textarea_field', 'url' => 'esc_url_raw', 'email' => 'sanitize_email', 'image' => 'absint', 'product' => 'absint', 'number' => 'absint', 'checkbox' => 'wp_validate_boolean' ];
		$c->add_setting( "nr_$key", [ 'default' => nr_defaults()[ $key ], 'sanitize_callback' => $clean[ $type ] ] );
		$args = [ 'label' => $label, 'section' => $section, 'description' => $note ];
		if ( 'image' === $type ) {
			$c->add_control( new WP_Customize_Media_Control( $c, "nr_$key", $args + [ 'mime_type' => 'image' ] ) );
			return;
		}
		if ( 'product' === $type ) {
			$args += [ 'type' => 'select', 'choices' => nr_product_choices() ];
		}
		$c->add_control( "nr_$key", $args + [ 'type' => $type ] );
	};
	$c->add_section( 'nr_shop', [ 'title' => 'দোকানের তথ্য', 'panel' => 'nr' ] );
	foreach ( [ 'phone' => 'ফোন', 'whatsapp' => 'WhatsApp নম্বর (880 দিয়ে)', 'email' => 'ই-মেইল', 'address' => 'ঠিকানা', 'hours' => 'কখন কল ধরেন' ] as $k => $l ) {
		$add( 'nr_shop', $k, $l );
	}
	$add( 'nr_shop', 'charge_in', 'যশোর শহরে ডেলিভারি', 'text', 'শুধু লেখা হিসেবে দেখায়। আসল চার্জ বদলাতে WooCommerce > Settings > Shipping।' );
	$add( 'nr_shop', 'charge_out', 'সারা দেশে ডেলিভারি' );
	$add( 'nr_shop', 'refund_days', 'ভেজাল হলে কতদিনে ফেরত (দিন)', 'number' );
	foreach ( [ 'facebook' => 'Facebook', 'instagram' => 'Instagram', 'map' => 'Google ম্যাপ' ] as $k => $l ) {
		$add( 'nr_shop', $k, "$l লিংক", 'url' );
	}
	$add( 'nr_shop', 'one_page', 'ব্যাগের পেজ থেকেই অর্ডার', 'checkbox', 'ব্যাগের পেজেই নাম, মোবাইল আর ঠিকানার ঘর থাকে। বন্ধ করলে অর্ডারের জন্য আগের মতো আলাদা পেজ খোলে।' );
	$add( 'nr_shop', 'side_bag', 'ব্যাগ পাশ থেকে খুলবে', 'checkbox', 'ব্যাগে চাপলে পেজ না বদলে ডান পাশে ব্যাগটা খোলে। বন্ধ করলে সোজা ব্যাগের পেজে যায়।' );
	$add( 'nr_shop', 'side_open', 'কিছু রাখলে ব্যাগ নিজেই খুলবে', 'checkbox', 'টিক না থাকলে পণ্যটা শুধু উড়ে ব্যাগে ঢোকে, আর ব্যাগ খোলে চাপলে।' );
	$add( 'nr_shop', 'simple_checkout', 'চেকআউটে শুধু নাম, মোবাইল আর ঠিকানা', 'checkbox', 'Checkout Field Editor প্লাগইনে নিজের বানানো ঘরগুলো দেখাতে চাইলে এই টিক তুলে দিন।' );
	if ( ! $built ) {
		$add( 'nr_shop', 'page_home', 'হোমে নিজের বানানো পেজ দেখান', 'checkbox', 'টিক না থাকলে থিমের নতুন হোম দেখায়। টিক দিলে Settings > Reading-এ বাছা আপনার পুরোনো পেজটা দেখায়। নতুন হোমটাই Elementor-এ বদলাতে চাইলে Appearance > NOORIYAH সেটআপ-এ যান।' );
	}
	$add( 'nr_shop', 'page_cache', 'তৈরি পেজ জমা রেখে তাড়াতাড়ি দেখানো', 'checkbox', 'ব্যাগ খালি থাকলে ক্রেতা জমানো পেজ পান। দাম, স্টক বা লেখা বদলালে নিজে থেকেই নতুন হয়। আলাদা cache প্লাগইন চালু থাকলে এটা এমনিই বন্ধ থাকে।' );
	$add( 'nr_shop', 'late_js', 'প্লাগইনের স্ক্রিপ্ট পেজ আঁকার পরে', 'checkbox', 'ফোনে পেজ আগে দেখা যায়। কোনো প্লাগইন ঠিকমতো না চললে এই টিক তুলে দেখুন।' );
	$add( 'nr_shop', 'english', 'English ভার্সন চালু', 'checkbox', 'উপরে বাংলা / English বদলানোর লিংক থাকে। বন্ধ করলে /en/ পেজগুলো আর খোলে না।' );
	if ( $built ) {
		return;
	}

	for ( $i = 1; $i <= 6; $i++ ) {
		$c->add_section( "nr_slide$i", [ 'title' => 'স্লাইড ' . nr_digits( $i ), 'panel' => 'nr', 'description' => 'শিরোনাম খালি রাখলে এই স্লাইড দেখাবে না।' ] );
		$add( "nr_slide$i", "slide{$i}_heading", 'শিরোনাম' );
		$add( "nr_slide$i", "slide{$i}_text", 'এক লাইনের কথা', 'textarea' );
		$add( "nr_slide$i", "slide{$i}_button", 'বোতামের লেখা' );
		$add( "nr_slide$i", "slide{$i}_product", 'পণ্য', 'product', 'বেছে দিলে দাম নিজে থেকেই আসবে।' );
		$add( "nr_slide$i", "slide{$i}_link", 'অন্য কোথাও নিতে চাইলে লিংক', 'url', 'খালি থাকলে উপরের পণ্যে যায়।' );
		$add( "nr_slide$i", "slide{$i}_wide", 'বড় পর্দার ছবি', 'image', '২০০০ × ৮৪৮। পণ্য ছবির ডান দিকে রাখুন, বাঁ দিক সবুজে ঢাকা পড়ে। ছবিতে লেখা বসাবেন না।' );
		$add( "nr_slide$i", "slide{$i}_phone", 'ফোনের ছবি', 'image', '৮৪০ × ৫৮০। খালি থাকলে বড় ছবিটাই দেখায়।' );
	}
	foreach ( [ 1, 2 ] as $i ) {
		$c->add_section( "nr_promo$i", [ 'title' => 'ছোট ব্যানার ' . nr_digits( $i ), 'panel' => 'nr' ] );
		$add( "nr_promo$i", "promo{$i}_product", 'পণ্য', 'product' );
		$add( "nr_promo$i", "promo{$i}_heading", 'শিরোনাম' );
		$add( "nr_promo$i", "promo{$i}_text", 'এক লাইনের কথা' );
		$add( "nr_promo$i", "promo{$i}_image", 'ছবি', 'image', '৭২০ × ৪৮০' );
	}
	$c->add_section( 'nr_reviews', [ 'title' => 'হোমের রিভিউ', 'panel' => 'nr', 'description' => 'শুধু আসল ক্রেতার লেখা দিন। লেখা খালি রাখলে সেটা দেখাবে না।' ] );
	for ( $i = 1; $i <= NR_REVIEWS; $i++ ) {
		$add( 'nr_reviews', "review{$i}_text", 'রিভিউ ' . nr_digits( $i ), 'textarea' );
		$add( 'nr_reviews', "review{$i}_who", 'ক্রেতার নাম' );
		$add( 'nr_reviews', "review{$i}_photo", 'ক্রেতার দেওয়া ছবি', 'image', 'তার অনুমতি নিয়ে দিন। খালি রাখলে নিচের পণ্যের ছবি আসে।' );
		$add( 'nr_reviews', "review{$i}_what", 'কোথায়, কবে' );
		$add( 'nr_reviews', "review{$i}_product", 'কোন পণ্য নিয়ে (ছবিতে চাপলে সেখানে যায়)', 'product' );
	}
} );

function nr_product_choices() {
	$out = [ 0 => 'কোনো পণ্য নয়' ];
	if ( function_exists( 'nr_catalog' ) ) {
		foreach ( nr_catalog()['items'] as $item ) {
			foreach ( $item['one'] ? [ $item['sizes'][0] ] : $item['sizes'] as $s ) {
				// এক পেজে কয়েক সাইজ থাকলে শুধু নাম, নইলে শেষ সাইজটার নাম দেখিয়ে ভুল বোঝাত
				$out[ $s['page'] ] = $item['name'] . ( $item['one'] || isset( $out[ $s['page'] ] ) || '' === $s['label'] ? '' : ', ' . $s['label'] );
			}
		}
	}
	return $out;
}
