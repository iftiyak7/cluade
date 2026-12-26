<?php
defined( 'ABSPATH' ) || exit;

/** ডিজাইনের সাথে আসা তথ্য (লেখা, আইকন, ছবির মাপ)। */
function nr_known( $part ) {
	static $all = null;
	if ( null === $all ) {
		$all = require NR_DIR . '/inc/known.php';
	}
	return $all[ $part ] ?? [];
}

/** সংখ্যা বাংলায়: 135000 থেকে ১,৩৫,০০০। English পেজে 1,35,000। */
function nr_bn( $n ) {
	$n   = round( (float) $n, 2 );
	$int = (string) abs( (int) $n );
	$dec = rtrim( substr( number_format( abs( $n ) - (int) $int, 2, '.', '' ), 1 ), '0' );
	if ( strlen( $int ) > 3 ) {
		$int = preg_replace( '/\B(?=(\d{2})+$)/', ',', substr( $int, 0, -3 ) ) . ',' . substr( $int, -3 );
	}
	return nr_digits( ( $n < 0 ? '-' : '' ) . $int . ( '.' === $dec ? '' : $dec ) );
}
function nr_digits( $s ) {
	if ( nr_en() ) {
		return (string) $s;
	}
	return strtr( (string) $s, [ '0' => '০', '1' => '১', '2' => '২', '3' => '৩', '4' => '৪', '5' => '৫', '6' => '৬', '7' => '৭', '8' => '৮', '9' => '৯' ] );
}
function nr_taka( $n ) {
	return '৳' . nr_bn( $n );
}

function nr_icon( $name ) {
	$i = nr_known( 'icons' );
	return '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">' . ( $i[ $name ] ?? '' ) . '</svg>';
}

/** থিমের সাথে আসা ছবি। */
/** Elementor-এর editor-এর ভেতরে পেজটা খোলা হয়েছে কি না। */
function nr_in_builder() {
	return isset( $_GET['elementor-preview'] ); // phpcs:ignore
}
/** হোমটা থিমের front-page.php আঁকছে কি না: থিমের নিজের সাজ, বা Elementor-এ NOORIYAH ব্লক দিয়ে সাজানো হোম। */
function nr_own_home() {
	$built = function_exists( 'nr_built_home' ) && nr_built_home();
	return is_front_page() && ! ( is_page() && ( nr_in_builder() || ( ! $built && nr_opt( 'page_home' ) ) ) );
}

function nr_img( $name, $alt = '', $attrs = '' ) {
	$size = nr_known( 'pics' )[ $name ] ?? null;
	return '<img src="' . esc_url( NR_URI . "/assets/img/$name.webp" ) . '" alt="' . esc_attr( $alt ) . '"' . ( $size ? " width=\"$size[0]\" height=\"$size[1]\"" : '' ) . ( $attrs ? " $attrs" : '' ) . '>';
}

function nr_wa( $text ) {
	return 'https://wa.me/' . preg_replace( '/\D/', '', nr_opt( 'whatsapp' ) ) . '?text=' . rawurlencode( $text );
}
/** কয়েক লাইনের মেসেজ: esc_url() লাইন ভাঙার চিহ্ন ফেলে দেয়, তাই href-এ এটা। */
function nr_wa_attr( $text ) {
	return esc_attr( nr_wa( $text ) );
}
function nr_tel() {
	$d = preg_replace( '/\D/', '', nr_opt( 'phone' ) );
	return 'tel:' . ( 0 === strpos( $d, '0' ) ? "+88$d" : "+$d" );
}

/** "যশোর শহরে ফ্রি, সারা দেশে ৳১১০" */
function nr_charge_line() {
	return 'যশোর শহরে ' . nr_charge( 'charge_in' ) . ', সারা দেশে ' . nr_charge( 'charge_out' );
}
/** Customize-এর ঘরে শুধু "৳" থেকে গেলে বা খালি হয়ে গেলে আগের চার্জটাই দেখায়, আধখানা দাম না। */
function nr_charge( $k, $rule = true ) {
	$v = trim( nr_opt( $k ) );
	$v = preg_match( '/[\p{L}\p{N}]/u', $v ) ? $v : nr_defaults()[ $k ];
	return $rule && function_exists( 'nr_free_words' ) ? nr_free_words( $k, $v ) : $v;
}
function nr_days() {
	return nr_digits( nr_opt( 'refund_days' ) ) . ' দিন';
}

/** দোকানের পেজের লিংক। */
function nr_shop_url() {
	return function_exists( 'wc_get_page_permalink' ) ? wc_get_page_permalink( 'shop' ) : home_url( '/' );
}
function nr_cart_url() {
	return function_exists( 'wc_get_cart_url' ) ? wc_get_cart_url() : home_url( '/' );
}

/** এই টেমপ্লেট বা এই ঠিকানার প্রকাশিত পেজ থাকলে তার নম্বর, না থাকলে 0। */
function nr_page( $key ) {
	static $found = [];
	if ( isset( $found[ $key ] ) ) {
		return $found[ $key ];
	}
	$pages = [
		'verify'  => [ 'templates/verify.php', [] ],
		'about'   => [ 'templates/about.php', [ 'about-us', 'about-us-3', 'about' ] ],
		'contact' => [ 'templates/contact.php', [ 'contact-us', 'contact' ] ],
		'track'     => [ 'templates/track.php', [] ],
		'complaint' => [ 'templates/complaint.php', [] ],
		'returns' => [ '', [ 'refund_returns', 'refund-and-returns-policy', 'returns' ] ],
		'terms'   => [ '', [ 'terms-and-conditions', 'terms' ] ],
		'privacy' => [ '', [ 'privacy-policy' ] ],
	];
	list( $tpl, $slugs ) = $pages[ $key ];
	$id = 0;
	if ( $tpl ) {
		$ids = get_posts( [ 'post_type' => 'page', 'post_status' => 'publish', 'numberposts' => 1, 'fields' => 'ids', 'meta_key' => '_wp_page_template', 'meta_value' => $tpl ] );
		$id  = $ids ? $ids[0] : 0;
	}
	if ( ! $id && 'privacy' === $key ) {
		$id = (int) get_option( 'wp_page_for_privacy_policy' );
	}
	if ( ! $id && 'terms' === $key ) {
		$id = (int) get_option( 'woocommerce_terms_page_id' );
	}
	foreach ( $id ? [] : $slugs as $slug ) {
		$p = get_page_by_path( $slug );
		if ( $p && 'publish' === $p->post_status ) {
			$id = $p->ID;
			break;
		}
	}
	return $found[ $key ] = $id && 'publish' === get_post_status( $id ) ? $id : 0;
}

/** মেনুর লিংক: [ঠিকানা, নাম, এখন এই পেজে কি না]। যে পেজ নেই সেটা বাদ যায়। */
/** ট্র্যাক বা অভিযোগের পেজে আছি কি না। এখানে কেনার ডাক আর ভাসমান ব্যাগ দেখাই না, ফর্মের উপরে পড়ত। */
function nr_on_help() {
	$ids = array_filter( [ nr_page( 'track' ), nr_page( 'complaint' ) ] );
	return $ids && is_page( $ids );
}
function nr_links( $keys ) {
	$names = [ 'shop' => 'দোকান', 'verify' => 'যাচাই ও ফেরত', 'about' => 'আমাদের কথা', 'contact' => 'যোগাযোগ', 'track' => 'অর্ডার ট্র্যাক', 'complaint' => 'অভিযোগ জানান', 'returns' => 'ফেরত ও রিফান্ড', 'terms' => 'শর্তাবলী', 'privacy' => 'গোপনীয়তা' ];
	$out   = [];
	foreach ( $keys as $k ) {
		if ( 'shop' === $k ) {
			$out[] = [ nr_shop_url(), $names[ $k ], function_exists( 'is_woocommerce' ) && is_woocommerce() ];
		} elseif ( $id = nr_page( $k ) ) {
			$out[] = [ get_permalink( $id ), $names[ $k ], is_page( $id ) ];
		}
	}
	return $out;
}

/** Appearance > Menus-এ মেনু বানালে সেটার লিংক, না বানালে উপরেরগুলো। */
function nr_menu_links( $where, $keys ) {
	$locations = get_nav_menu_locations();
	$items     = empty( $locations[ $where ] ) ? [] : wp_get_nav_menu_items( $locations[ $where ] );
	$links     = [];
	foreach ( $items ?: [] as $i ) {
		if ( ! (int) $i->menu_item_parent ) {
			$links[] = [ $i->url, $i->title, untrailingslashit( $i->url ) === untrailingslashit( home_url( add_query_arg( [] ) ) ) ];
		}
	}
	return $links ?: nr_links( $keys );
}
/** দোকানের নিজের উপরের মেনুতে এই লিংকটা আছে কি না, থাকলে থিম আর দেখায় না। English পেজে ঠিকানা /en/ দিয়েও হতে পারে। */
function nr_in_menu( $url ) {
	$same = function ( $u ) {
		return untrailingslashit( function_exists( 'nr_en_url' ) && nr_en() ? nr_en_url( $u ) : $u );
	};
	return in_array( $same( $url ), array_map( $same, array_column( nr_menu_links( 'primary', [] ), 0 ) ), true );
}
function nr_menu( $where, $keys, $tail = '' ) {
	$html = '';
	foreach ( nr_menu_links( $where, $keys ) as list( $url, $name, $here ) ) {
		$a     = '<a href="' . esc_url( $url ) . '"' . ( $here ? ' aria-current="page"' : '' ) . '>' . esc_html( $name ) . $tail . '</a>';
		$html .= 'primary' === $where && ! $tail ? $a : "<li>$a</li>";
	}
	return $html;
}

function nr_fold( $q, $html, $open = false ) {
	return '<details class="fold"' . ( $open ? ' open' : '' ) . '><summary>' . esc_html( $q ) . nr_icon( 'down' ) . '</summary>' . $html . '</details>';
}
