<?php
/**
 * হোমের অংশগুলো। থিমের নিজের হোম আর Elementor-এর ব্লক, দুটোই এখান থেকে আঁকে, তাই দুই জায়গায় একই রকম দেখায়।
 *
 * Elementor-এ বানানো হোমে শুধু এই ব্লকগুলো থাকলে পেজটা থিম নিজেই আঁকে: Elementor-এর CSS আর script নামে না, পেজ আগের মতোই হালকা থাকে।
 * অন্য কিছু (Elementor-এর নিজের widget, রং, ফাঁকা) যোগ করলে তখন Elementor দিয়েই আঁকা হয়।
 */
defined( 'ABSPATH' ) || exit;

/**
 * কোন অংশে কী কী বদলানো যায়: ঘর => [ ধরন, নাম, কখন দেখাবে বা নোট, আরও ]।
 * ধরন: text, area, url, image, icon, product, cat, cats, pick, number, hidden, rows
 */
function nr_blocks() {
	$auto = 'এগুলোর জায়গায় সংখ্যা নিজে থেকে বসে: {চার্জ}, {শহরের চার্জ}, {ফেরতের দিন}, {ল্যাব}। চাইলে মুছে নিজের কথা লিখুন।';
	$fact = [ 'icon' => [ 'icon', 'আইকন' ], 'title' => [ 'text', 'বড় লেখা' ], 'text' => [ 'area', 'ছোট লেখা', $auto ] ];
	return [
		'slider'   => [
			'title'  => 'বড় স্লাইডার', 'icon' => 'eicon-slides',
			'fields' => [
				'slides' => [ 'rows', 'স্লাইড', 'টেনে আগে-পরে করা যায়।', [
					'heading' => [ 'text', 'শিরোনাম', 'খালি রাখলে এই স্লাইড দেখাবে না।' ],
					'text'    => [ 'area', 'এক লাইনের কথা' ],
					'button'  => [ 'text', 'বোতামের লেখা' ],
					'product' => [ 'product', 'পণ্য', 'বেছে দিলে দাম নিজে থেকেই আসবে।' ],
					'link'    => [ 'url', 'লিংক', 'খালি থাকলে উপরের পণ্যে যায়।' ],
					'wide'    => [ 'image', 'বড় পর্দার ছবি', '২০০০ × ৮৪৮। পণ্য ছবির ডান দিকে রাখুন, বাঁ দিক সবুজে ঢাকা পড়ে। ছবিতে লেখা বসাবেন না।' ],
					'phone'   => [ 'image', 'ফোনের ছবি', '৮৪০ × ৫৮০। খালি থাকলে বড় ছবিটাই দেখায়।' ],
					'made'    => [ 'hidden', '' ],
				], 'heading' ],
			],
		],
		'facts'    => [
			'title'  => 'চার কথার সারি', 'icon' => 'eicon-info-box',
			'fields' => [ 'items' => [ 'rows', 'কথাগুলো', '', $fact, 'title' ] ],
		],
		'cats'     => [
			'title'  => 'ক্যাটাগরি', 'icon' => 'eicon-gallery-grid',
			'fields' => [
				'heading' => [ 'text', 'শিরোনাম' ],
				'items'   => [ 'rows', 'ক্যাটাগরি', 'সব মুছে দিলে দোকানের প্রথম ৭টা নিজে থেকে আসে।', [
					'cat'   => [ 'cat', 'ক্যাটাগরি' ],
					'name'  => [ 'text', 'অন্য নাম', 'খালি রাখলে ক্যাটাগরির নিজের নাম।' ],
					'image' => [ 'image', 'অন্য ছবি', 'খালি রাখলে আগের ছবিটাই।' ],
				], 'cat' ],
				'all'     => [ 'text', 'শেষ ঘরের লেখা', 'এটা চাপলে পুরো দোকান খোলে। খালি রাখলে ঘরটা থাকে না।' ],
			],
		],
		'products' => [
			'title'  => 'পণ্যের সারি', 'icon' => 'eicon-products',
			'fields' => [
				'heading' => [ 'text', 'শিরোনাম' ],
				'from'    => [ 'pick', 'কোন পণ্য', '', [ 'best' => 'যেগুলো বেশি বিক্রি হচ্ছে', 'cats' => 'ক্যাটাগরি থেকে', 'hand' => 'নিজে বেছে দেব' ] ],
				'cats'    => [ 'cats', 'ক্যাটাগরি', 'কয়েকটা দিলে সবগুলো থেকে মিলিয়ে আসে।', [ 'from' => 'cats' ] ],
				'items'   => [ 'rows', 'পণ্য', 'টেনে আগে-পরে করা যায়।', [ 'product' => [ 'product', 'পণ্য' ] ], 'product', [ 'from' => 'hand' ] ],
				'limit'   => [ 'number', 'কয়টা', '', [ 'from' => [ 'best', 'cats' ] ] ],
				'more'    => [ 'text', 'পাশের লিংকের লেখা', 'খালি রাখলে লিংকটা থাকে না।' ],
				'link'    => [ 'url', 'লিংক কোথায় যাবে', 'খালি রাখলে নিজে থেকেই ঠিক জায়গায় যায়।' ],
				'look'    => [ 'pick', 'পেছনের রং', '', [ 'row' => 'সাদা', 'best' => 'হালকা রঙিন' ] ],
			],
		],
		'promos'   => [
			'title'  => 'ছোট ব্যানার', 'icon' => 'eicon-banner',
			'fields' => [
				'items' => [ 'rows', 'ব্যানার', 'জোড়ায় জোড়ায় ভালো দেখায়।', [
					'product' => [ 'product', 'পণ্য', 'দাম আর লিংক এখান থেকে আসে।' ],
					'heading' => [ 'text', 'শিরোনাম' ],
					'text'    => [ 'text', 'এক লাইনের কথা' ],
					'image'   => [ 'image', 'ছবি', '৭২০ × ৪৮০। খালি থাকলে পণ্যের ছবি।' ],
					'made'    => [ 'hidden', '' ],
				], 'heading' ],
			],
		],
		'assure'   => [
			'title'  => 'ফেরতের কথা', 'icon' => 'eicon-check-circle',
			'fields' => [
				'heading' => [ 'text', 'শিরোনাম', $auto ],
				'more'    => [ 'text', 'পাশের লিংকের লেখা', 'খালি রাখলে লিংকটা থাকে না।' ],
				'link'    => [ 'url', 'লিংক কোথায় যাবে', 'খালি রাখলে "যাচাই ও ফেরত" পেজে যায়।' ],
				'items'   => [ 'rows', 'কথাগুলো', '', $fact, 'title' ],
			],
		],
		'reviews'  => [
			'title'  => 'ক্রেতার রিভিউ', 'icon' => 'eicon-review',
			'fields' => [
				'heading' => [ 'text', 'শিরোনাম' ],
				'more'    => [ 'text', 'পাশের লিংকের লেখা', 'খালি রাখলে লিংকটা থাকে না।' ],
				'link'    => [ 'url', 'লিংক কোথায় যাবে', 'খালি রাখলে আপনার Facebook পেজে যায়।' ],
				'items'   => [ 'rows', 'রিভিউ', 'শুধু আসল ক্রেতার লেখা দিন।', [
					'text'    => [ 'area', 'কী লিখেছেন' ],
					'who'     => [ 'text', 'ক্রেতার নাম' ],
					'photo'   => [ 'image', 'ক্রেতার দেওয়া ছবি', 'নামের পাশে গোল করে দেখায়। তার অনুমতি নিয়ে দিন। খালি রাখলে পণ্যের ছবি, পণ্যও না থাকলে নামের প্রথম অক্ষর।' ],
					'what'    => [ 'text', 'কোথায়, কবে' ],
					'product' => [ 'product', 'কোন পণ্য নিয়ে', 'ছবিতে চাপলে এই পণ্যে যায়।' ],
				], 'who' ],
			],
		],
	];
}

/** থিমের নিজের হোম: Customize-এ যা লেখা আছে তা দিয়ে। Elementor-এ হোম বানানোর সময়ও এখান থেকেই শুরু হয়। */
function nr_home_start() {
	$cats   = nr_cats();
	$slides = $promos = $says = [];
	foreach ( range( 1, 6 ) as $i ) {
		$old = nr_known( 'slides' )[ $i - 1 ] ?? null;
		$to  = nr_opt( "slide{$i}_link" );
		if ( ! $to && $old && $old['link'] ) {
			$to = 'shop' === $old['link'] ? nr_shop_url() : ( $cats[ $old['link'] ]['url'] ?? '' );
		}
		$row = [ 'link' => $to, 'made' => $old['pic'] ?? '' ];
		foreach ( [ 'heading', 'text', 'button', 'product', 'wide', 'phone' ] as $k ) {
			$row[ $k ] = nr_opt( "slide{$i}_$k" );
		}
		if ( '' !== trim( $row['heading'] ) && ( $old || $row['wide'] ) ) {
			$slides[] = $row;
		}
	}
	foreach ( nr_known( 'promos' ) as $i => $made ) {
		$i++;
		$promos[] = [ 'product' => nr_opt( "promo{$i}_product" ), 'heading' => nr_opt( "promo{$i}_heading" ), 'text' => nr_opt( "promo{$i}_text" ), 'image' => nr_opt( "promo{$i}_image" ), 'made' => $made['pic'] ];
	}
	for ( $i = 1; $i <= NR_REVIEWS; $i++ ) {
		$row = [ 'text' => trim( (string) nr_opt( "review{$i}_text" ) ), 'who' => trim( (string) nr_opt( "review{$i}_who" ) ), 'photo' => nr_opt( "review{$i}_photo" ), 'what' => nr_opt( "review{$i}_what" ), 'product' => nr_opt( "review{$i}_product" ) ];
		if ( '' !== $row['text'] ) {
			$says[] = $row;
		}
	}
	$name = function ( $k ) use ( $cats ) {
		return $cats[ $k ]['name'];
	};
	$row  = function ( $id, $heading, $from ) {
		return [ 'products', [ 'heading' => $heading, 'from' => 'cats', 'cats' => $from, 'limit' => 8, 'more' => 'সব দেখুন', 'look' => 'row' ], "row-$id" ];
	};
	$out  = [
		[ 'slider', [ 'slides' => $slides ], 'slides' ],
		[ 'facts', [ 'items' => [
			[ 'icon' => 'cash', 'title' => 'হাতে পেয়ে টাকা দিন', 'text' => 'ক্যাশ অন ডেলিভারি' ],
			[ 'icon' => 'truck', 'title' => 'যশোর শহরে {শহরের চার্জ} ডেলিভারি', 'text' => 'সারা দেশে {চার্জ}' ],
			[ 'icon' => 'shield', 'title' => 'ভেজালে টাকা ফেরত', 'text' => 'ডেলিভারির {ফেরতের দিন} দিনের মধ্যে' ],
			[ 'icon' => 'lab', 'title' => '{ল্যাব}টি পণ্য ল্যাবে পরীক্ষিত', 'text' => 'যবিপ্রবি (JUST) ল্যাবে' ],
		] ], 'facts' ],
		[ 'cats', [ 'heading' => 'কী খুঁজছেন?', 'items' => array_map( function ( $k ) {
			return [ 'cat' => $k ];
		}, array_slice( array_keys( $cats ), 0, 7 ) ), 'all' => 'সব পণ্য' ], 'cats-h' ],
		[ 'products', [ 'heading' => 'বেশি বিক্রি হচ্ছে', 'from' => 'best', 'limit' => 8, 'more' => 'সব দেখুন', 'look' => 'best' ], 'best-h' ],
		[ 'promos', [ 'items' => $promos ], 'promos' ],
	];
	if ( isset( $cats['honey'] ) ) {
		$gur   = isset( $cats['gur'] );
		$out[] = $row( 'honey', $name( 'honey' ) . ( $gur ? ' ও ' . $name( 'gur' ) : '' ), $gur ? [ 'honey', 'gur' ] : [ 'honey' ] );
	}
	if ( isset( $cats['oil'], $cats['spices'] ) ) {
		$out[] = $row( 'kitchen', $name( 'oil' ) . ' ও ' . $name( 'spices' ), [ 'oil', 'spices' ] );
	}
	if ( isset( $cats['dates'], $cats['nuts-seeds'] ) ) {
		$out[] = $row( 'nuts', $name( 'dates' ) . ', ' . $name( 'nuts-seeds' ), [ 'dates', 'nuts-seeds' ] );
	}
	$out[] = [ 'assure', [ 'heading' => 'কথা না মিললে {ফেরতের দিন} দিনে ফেরত', 'more' => 'পুরো নিয়ম', 'items' => [
		[ 'icon' => 'open', 'title' => 'সামনেই খুলে দেখুন', 'text' => 'ডেলিভারিকর্মী থাকতেই প্যাকেট খুলুন। ভাঙা, লিক বা ভুল হলে তখনই ফেরত দিন।' ],
		[ 'icon' => 'shield', 'title' => 'ভেজাল হলে পুরো টাকা', 'text' => 'দোষ আমাদের হলে সিল ভাঙা থাকলেও ফেরত নিই, কুরিয়ার খরচও আমাদের।' ],
		[ 'icon' => 'lab', 'title' => 'ল্যাবের কথা শুধু যেটার হয়েছে', 'text' => 'পরীক্ষিত {ল্যাব}টা পণ্যে চিহ্ন দেওয়া আছে।' ],
	] ], 'assure-h' ];
	$out[] = [ 'reviews', [ 'heading' => 'হাতে পেয়ে যা লিখেছেন', 'more' => nr_opt( 'facebook' ) ? 'Facebook-এ দেখুন' : '', 'items' => $says ], 'rev-h' ];
	return $out;
}

/* ── মান গুছিয়ে নেওয়া ── */

/** Elementor-এর আর Customize-এর মান একই চেহারায় আনা: লিংক শুধু ঠিকানা, ছবি শুধু নম্বর বা ঠিকানা। */
function nr_block_values( $fields, $set ) {
	$out = [];
	foreach ( $fields as $k => $f ) {
		$v = $set[ $k ] ?? '';
		if ( 'rows' === $f[0] ) {
			$out[ $k ] = array_map( function ( $r ) use ( $f ) {
				return nr_block_values( $f[3], (array) $r );
			}, array_values( is_array( $v ) ? $v : [] ) );
		} elseif ( 'cats' === $f[0] ) {
			$out[ $k ] = array_values( array_filter( (array) $v, 'is_string' ) );
		} elseif ( 'url' === $f[0] ) {
			$out[ $k ] = trim( (string) ( is_array( $v ) ? ( $v['url'] ?? '' ) : $v ) );
		} elseif ( 'image' === $f[0] ) {
			$url       = is_array( $v ) ? (string) ( $v['url'] ?? '' ) : '';
			$id        = is_array( $v ) ? (int) ( $v['id'] ?? 0 ) : (int) $v;
			$out[ $k ] = $id ?: ( false === strpos( $url, '/nooriyah/assets/img/' ) ? $url : '' ); // থিমের নিজের ছবি made থেকে আসে
		} elseif ( in_array( $f[0], [ 'product', 'number' ], true ) ) {
			$out[ $k ] = is_scalar( $v ) ? absint( $v ) : 0;
		} else {
			$out[ $k ] = is_scalar( $v ) ? (string) $v : '';
		}
	}
	return $out;
}

/** লেখার ভেতরের {চার্জ}, {ল্যাব} এসবের জায়গায় এখনকার সংখ্যা। */
function nr_fill( $s ) {
	return false === strpos( $s, '{' ) ? $s : strtr( $s, [ '{চার্জ}' => nr_charge( 'charge_out' ), '{শহরের চার্জ}' => nr_charge( 'charge_in' ), '{ফেরতের দিন}' => nr_digits( nr_opt( 'refund_days' ) ), '{ল্যাব}' => nr_bn( count( nr_tested() ) ) ] );
}

/** ছবি: [ঠিকানা, চওড়া, লম্বা, srcset, alt] বা null। */
function nr_photo( $v, $size ) {
	if ( is_int( $v ) && $v ) {
		$i = wp_get_attachment_image_src( $v, $size );
		return $i ? [ $i[0], $i[1], $i[2], 'full' === $size ? (string) wp_get_attachment_image_srcset( $v, 'full' ) : '', (string) get_post_meta( $v, '_wp_attachment_image_alt', true ) ] : null;
	}
	return is_string( $v ) && '' !== $v ? [ $v, 0, 0, '', '' ] : null;
}

/** Elementor-এর editor-এ আঁকা হচ্ছে কি না। তখন অসম্পূর্ণ জিনিসও দেখাই, যাতে কোথায় কী বাকি বোঝা যায়। */
function nr_editing() {
	return class_exists( '\Elementor\Plugin' ) && ! empty( \Elementor\Plugin::$instance->editor ) && ( \Elementor\Plugin::$instance->editor->is_edit_mode() || nr_in_builder() );
}

/* ── আঁকা ── */

function nr_block( $type, $set, $uid ) {
	return call_user_func( "nr_draw_$type", nr_block_values( nr_blocks()[ $type ]['fields'], $set ), sanitize_html_class( $uid ) );
}

function nr_more( $text, $url ) {
	return '' !== $text && $url ? '<a class="more" href="' . esc_url( $url ) . '">' . esc_html( $text ) . nr_icon( 'right' ) . '</a>' : '';
}

/** স্লাইডের সারি থেকে আঁকার মতো তথ্য। */
function nr_slide_list( $rows ) {
	$made = array_column( nr_known( 'slides' ), null, 'pic' );
	$out  = [];
	foreach ( $rows as $r ) {
		if ( '' === trim( $r['heading'] ) ) {
			continue;
		}
		$old  = $made[ $r['made'] ] ?? null;
		$item = $r['product'] ? nr_item( $r['product'] ) : null;
		$wide = nr_photo( $r['wide'], 'full' );
		if ( ! $wide && ! $old ) {
			if ( ! nr_editing() ) {
				continue;
			}
			$wide = [ 'data:image/svg+xml,' . rawurlencode( '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2000 848"><path fill="#e3f0cf" d="M0 0h2000v848H0z"/><text x="1350" y="440" font-size="56" text-anchor="middle" fill="#09784e">এখানে ছবি দিন (২০০০ × ৮৪৮)</text></svg>' ), 2000, 848, '', '' ];
		}
		$url = $r['link'] ?: ( $item ? $item['sizes'][ $item['at'] ]['url'] : nr_shop_url() );
		$x   = [ 'h' => $r['heading'], 'p' => $r['text'], 'go' => $r['button'] ?: 'দেখুন', 'url' => $url, 'size' => $item && ! $item['gone'] ? $item['sizes'][ $item['at'] ] : null, 'cut' => nr_known( 'cuts' )[ $old['cut'] ?? 'gur' ] ];
		if ( $wide ) {
			$phone = nr_photo( $r['phone'], 'large' ) ?: ( nr_photo( $r['wide'], 'large' ) ?: $wide );
			$x    += [ 'alt' => $wide[4], 'src' => $wide[0], 'set' => $wide[3], 'phone' => $phone ];
		} else {
			$img = NR_URI . "/assets/img/slide-{$old['pic']}";
			$x  += [ 'alt' => $old['alt'], 'src' => "$img-1280.webp", 'set' => "$img-1280.webp 1280w, $img-2000.webp 2000w", 'phone' => nr_photo( $r['phone'], 'large' ) ?: [ "$img-p.webp", 840, 580 ] ];
		}
		$out[] = $x;
	}
	return $out;
}

function nr_draw_slider( $v ) {
	$slides = nr_slide_list( $v['slides'] );
	if ( ! $slides ) {
		return '';
	}
	$waves = [ 'M0 18C60 2 130 40 220 34S330 6 400 24', 'M0 34C70 48 130 8 220 14S340 44 400 22' ];
	$many  = count( $slides );
	$li    = $dots = '';
	foreach ( $slides as $i => $s ) {
		$size = $s['phone'][1] ? ' width="' . (int) $s['phone'][1] . '" height="' . (int) $s['phone'][2] . '"' : '';
		$cut  = esc_attr( $s['cut'] );
		$wave = $waves[ $i % 2 ];
		$li  .= '<li class="slide" role="group" aria-roledescription="স্লাইড" aria-label="' . nr_bn( $many ) . 'টির ' . nr_bn( $i + 1 ) . ' নম্বর">'
			. '<a class="slide-pic" href="' . esc_url( $s['url'] ) . '" tabindex="-1"><picture><source media="(max-width: 47.99rem)" srcset="' . esc_attr( $s['phone'][0] ) . "\"$size>"
			. '<img src="' . esc_attr( $s['src'] ) . '"' . ( $s['set'] ? ' srcset="' . esc_attr( $s['set'] ) . '" sizes="(max-width: 90rem) 100vw, 1360px"' : '' ) . ' width="1280" height="543" alt="' . esc_attr( $s['alt'] ) . '"' . ( $i ? ' loading="lazy"' : ' fetchpriority="high"' ) . '></picture></a>'
			. "<svg class=\"cut-w\" viewBox=\"0 0 2560 1086\" preserveAspectRatio=\"xMidYMid slice\" aria-hidden=\"true\"><path class=\"cut-edge\" d=\"$cut\"/><path class=\"cut-fill\" d=\"{$cut}L-900 1086L-900 0Z\"/></svg>"
			. "<svg class=\"cut-p\" viewBox=\"0 0 400 48\" preserveAspectRatio=\"none\" aria-hidden=\"true\"><path class=\"cut-edge\" d=\"$wave\"/><path class=\"cut-fill\" d=\"{$wave}V49H0Z\"/></svg>"
			. '<div class="slide-copy"><h2>' . esc_html( $s['h'] ) . '</h2><p>' . esc_html( $s['p'] ) . '</p><div class="slide-buy">' . ( $s['size'] ? nr_price( $s['size'] ) : '' ) . '<a class="btn btn-lime" href="' . esc_url( $s['url'] ) . '">' . esc_html( $s['go'] ) . "</a></div></div></li>\n";
		$dots .= '<button type="button" data-dot="' . $i . '" aria-label="' . esc_attr( nr_bn( $i + 1 ) . ' নম্বর স্লাইড: ' . $s['h'] ) . '"' . ( $i ? '' : ' aria-current="true"' ) . '></button>';
	}
	return "<section class=\"slider container\" aria-roledescription=\"স্লাইডার\" aria-label=\"এখনকার আয়োজন\" data-slider><ul class=\"track\" tabindex=\"-1\">\n$li</ul>"
		. ( $many > 1 ? '<button class="arrow arrow-prev" type="button" data-go="-1" aria-label="আগের স্লাইড" hidden>' . nr_icon( 'left' ) . '</button><button class="arrow arrow-next" type="button" data-go="1" aria-label="পরের স্লাইড" hidden>' . nr_icon( 'right' ) . '</button>'
			. "<div class=\"dots\" hidden>$dots<button class=\"hold\" type=\"button\" data-hold aria-label=\"স্লাইড থামান\"><span class=\"on-play\">" . nr_icon( 'pause' ) . '</span><span class="on-hold">' . nr_icon( 'play' ) . '</span></button></div>' : '' )
		. '</section>';
}

/** আইকন, বড় লেখা, ছোট লেখা। ল্যাবে পরীক্ষিত পণ্য না থাকলে ল্যাবের সংখ্যার কথাটা বাদ যায়। */
function nr_fact_rows( $rows, $h, $p ) {
	$li = '';
	foreach ( $rows as $r ) {
		if ( '' === trim( $r['title'] . $r['text'] ) || ( false !== strpos( $r['title'] . $r['text'], '{ল্যাব}' ) && ! nr_tested() ) ) {
			continue;
		}
		$text = '' === trim( $r['text'] ) ? '' : "<$p>" . esc_html( nr_fill( $r['text'] ) ) . "</$p>";
		$li  .= '<li>' . nr_icon( $r['icon'] ) . "<div><$h>" . esc_html( nr_fill( $r['title'] ) ) . "</$h>$text</div></li>\n";
	}
	return $li;
}
function nr_draw_facts( $v ) {
	$li = nr_fact_rows( $v['items'], 'b', 'span' );
	return $li ? "<section class=\"facts-bar\" aria-label=\"যে কথাগুলো দিই\"><ul class=\"container\">\n$li</ul></section>" : '';
}

function nr_draw_cats( $v, $uid ) {
	$cats = nr_cats();
	$rows = array_filter( $v['items'], function ( $r ) use ( $cats ) {
		return isset( $cats[ $r['cat'] ] );
	} );
	if ( ! $rows ) {
		$rows = array_map( function ( $k ) {
			return [ 'cat' => $k, 'name' => '', 'image' => '' ];
		}, array_slice( array_keys( $cats ), 0, 7 ) );
	}
	$li = '';
	foreach ( $rows as $r ) {
		$c   = $cats[ $r['cat'] ];
		$own = nr_photo( $r['image'], 'woocommerce_thumbnail' );
		if ( ! $own && $c['pic'] ) {
			$pic = nr_img( $c['pic'] . '-s' );
		} else {
			$src = $own ? $own[0] : ( $c['image'] ? wp_get_attachment_image_url( $c['image'], 'woocommerce_thumbnail' ) : wc_placeholder_img_src() );
			$pic = '<img src="' . esc_url( $src ) . '" alt="" width="430" height="430">';
		}
		$li .= '<li' . ( $c['warm'] ? ' data-warm' : '' ) . '><a href="' . esc_url( $c['url'] ) . '"><span class="cpic' . ( ! $own && $c['pic'] ? '' : ' photo' ) . "\">$pic</span>" . esc_html( $r['name'] ?: $c['name'] ) . "</a></li>\n";
	}
	if ( '' !== trim( $v['all'] ) ) {
		$li .= '<li><a href="' . esc_url( nr_shop_url() ) . '"><span class="cpic cat-all">' . nr_bn( count( nr_items() ) ) . 'টা</span>' . esc_html( $v['all'] ) . '</a></li>';
	}
	return "<section class=\"sec cats-sec\" aria-labelledby=\"$uid\"><div class=\"container\"><h2 id=\"$uid\">" . esc_html( $v['heading'] ) . "</h2><ul class=\"cats\">\n$li</ul></div></section>";
}

/** কয়েক তাক মিলিয়ে: সবাই সমান ভাগ পায়, কারও কম থাকলে বাকিরা ভরে। "বেশি বিক্রি"-তে যেগুলো দেখানো হয়েছে সেগুলো শেষে। */
function nr_mix( $cats, $limit ) {
	if ( 1 === count( $cats ) ) {
		return nr_items( $cats, $limit );
	}
	$best = nr_items( [], 8, [], true, false );
	$all  = $take = [];
	foreach ( $cats as $k ) {
		$all[ $k ]  = array_diff_key( nr_items( [ $k ], 0, $best, false, false ), ...array_values( $all ) ?: [ [] ] );
		$take[ $k ] = min( count( $all[ $k ] ), (int) ceil( $limit / count( $cats ) ) );
	}
	$left = $limit - array_sum( $take );
	$out  = [];
	foreach ( $all as $k => $items ) {
		$more  = max( 0, min( $left, count( $items ) - $take[ $k ] ) );
		$left -= $more;
		$out  += array_slice( $items, 0, $take[ $k ] + $more, true );
	}
	return array_slice( $out + nr_items( $cats, 0, [], false, false ), 0, $limit, true );
}
function nr_draw_products( $v, $uid ) {
	$cats  = array_values( array_intersect( $v['cats'], array_keys( nr_cats() ) ) );
	$limit = min( 24, max( 1, $v['limit'] ?: 8 ) );
	$url   = nr_shop_url();
	if ( 'hand' === $v['from'] ) {
		$items = [];
		foreach ( $v['items'] as $r ) {
			$i = $r['product'] ? nr_card_of( $r['product'] ) : null;
			if ( $i && empty( $i['hidden'] ) ) {
				$items[ $i['key'] ] = $i;
			}
		}
	} elseif ( 'cats' === $v['from'] && $cats ) {
		$items = nr_mix( $cats, $limit );
		// লিংক যায় যে ক্যাটাগরিতে পণ্য সবচেয়ে বেশি
		$big = array_map( function ( $k ) {
			return count( nr_items( [ $k ] ) );
		}, $cats );
		$url = nr_cats()[ $cats[ array_search( max( $big ), $big, true ) ] ]['url'];
	} else {
		$items = nr_items( [], $limit, [], true, false );
	}
	if ( ! $items ) {
		return '';
	}
	return '<section class="sec ' . ( 'best' === $v['look'] ? 'best' : 'row' ) . "\" aria-labelledby=\"$uid\"><div class=\"container\"><div class=\"sec-head\"><h2 id=\"$uid\">" . esc_html( $v['heading'] ) . '</h2>' . nr_more( $v['more'], $v['link'] ?: $url ) . '</div>'
		. nr_rail( $items ) . '</div></section>';
}

function nr_draw_promos( $v ) {
	$made = array_column( nr_known( 'promos' ), null, 'pic' );
	$out  = [];
	foreach ( $v['items'] as $r ) {
		$item = $r['product'] ? nr_item( $r['product'] ) : null;
		if ( ! $item || $item['gone'] ) {
			continue;
		}
		$s     = $item['sizes'][ $item['pick'] ];
		$own   = nr_photo( $r['image'], 'large' );
		$same  = isset( $made[ $r['made'] ] ) && (int) $made[ $r['made'] ]['product'] === $r['product'];
		$out[] = '<a class="promo"' . ( $item['warm'] ? ' data-warm' : '' ) . ' href="' . esc_url( $s['url'] ) . '"><span class="promo-copy"><b>' . esc_html( $r['heading'] ) . '</b><span>' . esc_html( $r['text'] ) . '</span>' . nr_price( $s ) . '</span>'
			. ( $own || ! $same ? '<img src="' . esc_url( $own ? $own[0] : nr_pic( $s, true )[0] ) . '" alt="" width="720" height="480" loading="lazy">' : nr_img( $r['made'], '', 'loading="lazy"' ) ) . '</a>';
	}
	return $out ? '<section class="promos container" aria-label="আরও দেখুন">' . implode( "\n", $out ) . '</section>' : '';
}

function nr_draw_assure( $v, $uid ) {
	$rules = nr_page( 'verify' ) ?: nr_page( 'returns' );
	return "<section class=\"assure sec\" aria-labelledby=\"$uid\"><div class=\"container\"><div class=\"sec-head\"><h2 id=\"$uid\">" . esc_html( nr_fill( $v['heading'] ) ) . '</h2>' . nr_more( $v['more'], $v['link'] ?: ( $rules ? get_permalink( $rules ) : '' ) ) . "</div><ul>\n"
		. nr_fact_rows( $v['items'], 'h3', 'p' ) . '</ul></div></section>';
}

/** ক্রেতার লেখা, নিজে সরে। পাশে তার দেওয়া ছবি, না থাকলে যে পণ্যের কথা তার ছবি, সেটাও না থাকলে নামের প্রথম অক্ষর। */
function nr_draw_reviews( $v, $uid ) {
	$li = '';
	foreach ( $v['items'] as $r ) {
		$text = trim( $r['text'] );
		if ( '' === $text ) {
			continue;
		}
		$who  = trim( $r['who'] );
		$id   = $r['product'];
		$item = $id ? nr_item( $id ) : null;
		$own  = nr_photo( $r['photo'], 'thumbnail' );
		$own  = $own ? '<img class="own" src="' . esc_url( $own[0] ) . '" width="60" height="60" alt="" loading="lazy">' : '';
		if ( $item ) {
			$s    = array_values( array_filter( $item['sizes'], function ( $x ) use ( $id ) {
				return in_array( $id, [ (int) $x['page'], (int) $x['id'] ], true );
			} ) )[0] ?? $item['sizes'][0];
			$face = '<a class="say-pic" href="' . esc_url( $s['url'] ) . '" aria-label="' . esc_attr( $item['name'] ) . '">' . ( $own ?: nr_pic_html( $s ) ) . '</a>';
		} else {
			$face = '<span class="say-pic" aria-hidden="true">' . ( $own ?: ( preg_match( '/^[A-Za-z]/', $who ) ? esc_html( $who[0] ) : nr_icon( 'bag' ) ) ) . '</span>';
		}
		$li .= '<li><figure><blockquote' . ( mb_strlen( $text ) < 100 ? ' class="brief"' : '' ) . '>' . esc_html( $text ) . "</blockquote><figcaption>$face<span><strong>" . esc_html( $who ) . '</strong>' . esc_html( $r['what'] ) . "</span></figcaption></figure></li>\n";
	}
	return $li ? "<section class=\"reviews sec\" aria-labelledby=\"$uid\"><div class=\"container\"><div class=\"sec-head\"><h2 id=\"$uid\">" . esc_html( $v['heading'] ) . '</h2>' . nr_more( $v['more'], $v['link'] ?: nr_opt( 'facebook' ) ) . '</div>'
		. nr_slider( "<ul class=\"says rail\">$li</ul>", 'রিভিউ', 6500 ) . '</div></section>' : '';
}

/* ── Elementor-এ বানানো হোম ── */

/** ব্লকগুলো যে বাক্সে থাকে তার সাজ: পুরো চওড়া, কোনো বাড়তি ফাঁকা নেই। */
function nr_home_box() {
	$zero = [ 'unit' => 'px', 'top' => '0', 'right' => '0', 'bottom' => '0', 'left' => '0', 'isLinked' => true ];
	return [ 'content_width' => 'full', 'flex_direction' => 'column', 'flex_gap' => [ 'unit' => 'px', 'size' => 0, 'column' => '0', 'row' => '0', 'isLinked' => true ], 'padding' => $zero ];
}

/** Elementor-এর একটা ঘর আসলে খালি কি না: একক বা "সব পাশে সমান" লেখা থাকলেও মান না থাকলে খালি। */
function nr_blank( $v ) {
	if ( ! is_array( $v ) ) {
		return null === $v || '' === $v || false === $v;
	}
	foreach ( $v as $k => $x ) {
		if ( ! in_array( $k, [ 'unit', 'isLinked' ], true ) && ! nr_blank( $x ) ) {
			return false;
		}
	}
	return true;
}

/** Elementor-এর তথ্য থেকে ব্লকের তালিকা। সব সাধারণ হলে true, অন্য কিছু থাকলে false। */
function nr_home_walk( $els, &$out ) {
	$plain = true;
	$blocks = nr_blocks();
	foreach ( (array) $els as $e ) {
		$set  = array_filter( (array) ( $e['settings'] ?? [] ), function ( $v, $k ) {
			return ! in_array( $k, [ '_title', 'presetTitle', 'presetIcon' ], true ) && ! nr_blank( $v );
		}, ARRAY_FILTER_USE_BOTH );
		$kind = $e['elType'] ?? '';
		if ( 'widget' === $kind ) {
			$type = preg_replace( '/^nr-/', '', $e['widgetType'] ?? '', 1, $ours );
			if ( ! $ours || ! isset( $blocks[ $type ] ) ) {
				$plain = false;
				continue;
			}
			$plain = $plain && ! array_diff_key( $set, $blocks[ $type ]['fields'] );
			$out[] = [ $type, (array) $e['settings'], 'nr-' . ( $e['id'] ?? count( $out ) ) ];
			continue;
		}
		foreach ( $set as $k => $v ) {
			if ( 'container' !== $kind || ( 'content_width' !== $k && $v != ( nr_home_box()[ $k ] ?? null ) ) ) { // phpcs:ignore
				$plain = false;
			}
		}
		$plain = nr_home_walk( $e['elements'] ?? [], $out ) && $plain && 'container' === $kind;
	}
	return $plain;
}

/** Elementor-এ বানানো নতুন হোম থাকলে [ id, blocks, plain ], না থাকলে null। */
function nr_built_home() {
	static $got = false;
	if ( false !== $got ) {
		return $got;
	}
	$id = 'page' === get_option( 'show_on_front' ) ? (int) get_option( 'page_on_front' ) : 0;
	if ( ! $id || ! get_post_meta( $id, '_nooriyah_home', true ) || 'builder' !== get_post_meta( $id, '_elementor_edit_mode', true ) ) {
		return $got = null;
	}
	$data   = json_decode( (string) get_post_meta( $id, '_elementor_data', true ), true );
	$blocks = [];
	$plain  = nr_home_walk( $data, $blocks );
	if ( ! $data || ( ! $blocks && ! class_exists( '\Elementor\Plugin' ) ) ) {
		return $got = null; // একদম খালি পেজের চেয়ে থিমের হোম ভালো
	}
	return $got = [ 'id' => $id, 'blocks' => $blocks, 'plain' => $plain || ! class_exists( '\Elementor\Plugin' ) ];
}
/** হোমটা Elementor দিয়েই আঁকতে হবে কি না: বাড়তি কিছু থাকলে, বা Publish-এর আগে Preview দেখলে। */
function nr_home_by_builder() {
	$b = nr_built_home();
	return $b && ( ! $b['plain'] || is_preview() ) && class_exists( '\Elementor\Plugin' );
}

/** হোমের সব অংশ, পরপর। */
function nr_home_html() {
	$b    = nr_built_home();
	$html = '';
	foreach ( $b ? $b['blocks'] : nr_home_start() as $x ) {
		$html .= nr_block( ...$x ) . "\n";
	}
	return $html;
}

/** প্রথম স্লাইডের ছবি আগেভাগে আনা, যাতে হোম খুললেই দেখা যায়। */
function nr_preload_slide() {
	$b     = nr_built_home();
	$first = $b ? ( $b['blocks'][0] ?? null ) : nr_home_start()[0];
	if ( ! $first || 'slider' !== $first[0] ) {
		return;
	}
	$s = nr_slide_list( nr_block_values( nr_blocks()['slider']['fields'], $first[1] )['slides'] )[0] ?? null;
	if ( ! $s ) {
		return;
	}
	echo '<link rel="preload" as="image" href="' . esc_url( $s['phone'][0] ) . '" media="(max-width: 47.99rem)" fetchpriority="high">' . "\n";
	echo '<link rel="preload" as="image" href="' . esc_url( $s['src'] ) . '" imagesrcset="' . esc_attr( $s['set'] ) . '" imagesizes="(max-width: 90rem) 100vw, 1360px" media="(min-width: 48rem)" fetchpriority="high">' . "\n";
}
