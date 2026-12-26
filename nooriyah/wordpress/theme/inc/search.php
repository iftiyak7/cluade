<?php
/**
 * পণ্য খোঁজা: বাংলা, English বা Banglish, কাছাকাছি বানানেও।
 * টাইপ করার সময় browser খোঁজে (assets/app.js), Enter চাপলে বা script ছাড়া এখান থেকে। দুই জায়গার নিয়ম একই:
 * ../../../src/app.js-এর "@shared find" অংশ বদলালে এখানেও বদলাতে হবে।
 * পণ্যে বাড়তি শব্দ দেওয়ার জায়গা: পণ্য Edit > ডান পাশে "সার্চ কীওয়ার্ড"।
 */
defined( 'ABSPATH' ) || exit;

/** নামে বা কীওয়ার্ডে এক সারির যেকোনো শব্দ থাকলে পণ্যটা সারির বাকি শব্দগুলোতেও আসে, তাই নতুন পণ্যেও আলাদা করে লিখতে হয় না। */
const NR_SAME_WORDS = [
	'মধু modhu honey', 'তেল tel oil', 'ঘি ghee ghi', 'গুড় gur gud jaggery molasses', 'পাটালি patali', 'খেজুর khejur khajur date dates', 'বাদাম badam nut nuts',
	'কাঠবাদাম kathbadam almond almonds', 'কাজু কাজুবাদাম kaju cashew', 'চিনাবাদাম chinabadam peanut', 'পেস্তা pesta pistachio', 'আখরোট akhrot walnut', 'কিসমিস kismis raisin raisins',
	'মসলা মশলা moshla masala spice', 'হলুদ holud haldi turmeric', 'মরিচ morich mirchi chilli chili', 'গোলমরিচ golmorich pepper', 'জিরা jira jeera cumin', 'ধনিয়া ধনে dhonia dhone coriander', 'কালোজিরা kalojira kalijira nigella',
	'সরিষা shorisha sorisha mustard', 'তিল til sesame', 'তিসি tisi flax flaxseed', 'চিয়া chia', 'তোকমা tokma basil', 'তালমাখনা talmakhna', 'ইসবগুল isobgul psyllium', 'মেথি methi fenugreek',
	'বীজ সিড bij beej seed seeds', 'গুঁড়া গুড়া gura guro powder পাউডার', 'চাল chal rice', 'আটা ata flour', 'ডাল dal lentil', 'ছোলা chola chickpea', 'চা cha tea', 'কফি kofi coffee', 'দুধ dudh milk', 'চিনি chini sugar', 'লবণ lobon salt',
	'আদা ada ginger', 'রসুন rosun garlic', 'পেঁয়াজ peyaj onion', 'নারকেল নারিকেল narikel coconut', 'আচার achar pickle', 'ডুমুর ত্বীন dumur tin fig figs anjeer', 'আম am mango', 'কুমড়া কুমড়ার kumra pumpkin', 'সূর্যমুখী surjomukhi sunflower',
	'জয়তুন অলিভ joytun zaitun olive', 'এলাচ elach cardamom', 'দারুচিনি daruchini cinnamon', 'লবঙ্গ lobongo clove', 'আমলকী amloki amla', 'সজিনা sojina moringa', 'বিটরুট beetroot', 'চিড়া chira', 'মুড়ি muri',
];

// এগুলো পণ্যের নাম না, তাই অন্য শব্দ থাকলে বাদ যায়
const NR_SMALL_WORDS = 'দাম price dam daam কত koto কিনব কিনবো কিনতে kinbo kinte চাই chai lagbe লাগবে order অর্ডার buy ভালো valo bhalo best এর er the of for in bd';

/* ── শব্দ মেলানো ── */
function nr_norm( $s ) {
	static $unit = [ 'kg' => 'কেজি', 'kgs' => 'কেজি', 'kilo' => 'কেজি', 'কেজী' => 'কেজি', 'কিলো' => 'কেজি', 'g' => 'গ্রাম', 'gm' => 'গ্রাম', 'gms' => 'গ্রাম', 'gram' => 'গ্রাম', 'grams' => 'গ্রাম', 'l' => 'লিটার', 'ltr' => 'লিটার', 'liter' => 'লিটার', 'litre' => 'লিটার', 'ml' => 'মিলি' ];
	// nr_same() ভাঙা আর জোড়া দুইভাবে লেখা ড়, ঢ়, য়, ো, ৌ এক করে, তাই server-এ intl না থাকলেও চলে
	$s = nr_ascii( mb_strtolower( str_replace( "\u{0981}", '', nr_same( $s ) ) ) );
	$s = trim( preg_replace( [ '/(\d)(?=[^\d\s])/u', '/[^\p{L}\p{M}\p{N}]+/u' ], [ '$1 ', ' ' ], $s ) ?? '' );
	return implode( ' ', array_map( function ( $w ) use ( $unit ) {
		return $unit[ $w ] ?? $w;
	}, explode( ' ', $s ) ) );
}
function nr_sound( $w ) {
	static $con = [ 'ক' => 'k', 'খ' => 'k', 'গ' => 'g', 'ঘ' => 'g', 'ঙ' => 'n', 'ং' => 'n', 'চ' => 's', 'ছ' => 's', 'জ' => 'j', 'ঝ' => 'j', 'য' => 'j', 'ঞ' => 'n', 'ট' => 't', 'ঠ' => 't', 'ড' => 'd', 'ঢ' => 'd', 'ণ' => 'n', 'ত' => 't', 'থ' => 't', 'দ' => 'd', 'ধ' => 'd', 'ন' => 'n', 'প' => 'p', 'ফ' => 'f', 'ব' => 'b', 'ভ' => 'b', 'ম' => 'm', 'র' => 'r', 'ল' => 'l', 'শ' => 's', 'ষ' => 's', 'স' => 's', 'হ' => 'h', 'ৎ' => 't' ];
	static $vow = [ 'অ' => 'a', 'আ' => 'a', 'া' => 'a', 'ও' => 'a', "\u{09CB}" => 'a', 'ঔ' => 'a', "\u{09CC}" => 'a', 'এ' => 'e', 'ে' => 'e', 'ঐ' => 'ai', 'ৈ' => 'ai', 'ই' => 'i', 'ঈ' => 'i', 'ি' => 'i', 'ী' => 'i', 'উ' => 'u', 'ঊ' => 'u', 'ু' => 'u', 'ূ' => 'u', 'ঋ' => 'ri', 'ৃ' => 'ri' ];
	if ( preg_match( '/[\x{0980}-\x{09FF}]/u', $w ) ) {
		$c   = mb_str_split( strtr( $w, [ 'ক্ষ' => 'খ', 'জ্ঞ' => 'গ', "\u{09A1}\u{09BC}" => 'র', "\u{09A2}\u{09BC}" => 'র', "\u{09AF}\u{09BC}" => '~' ] ) );
		$out = '';
		foreach ( $c as $i => $x ) {
			$after = '্' === ( $c[ $i - 1 ] ?? '' );
			if ( isset( $vow[ $x ] ) ) {
				$out .= $vow[ $x ];
			} elseif ( isset( $con[ $x ] ) && ! ( $after && ( 'য' === $x || ( 'ব' === $x && 'ম' !== ( $c[ $i - 2 ] ?? '' ) ) ) ) ) {
				$out .= $con[ $x ];
			} elseif ( ! isset( $con[ $x ] ) ) {
				$out .= preg_match( '/[a-z0-9]/', $x ) ? $x : '';
				continue;
			}
			$next = $c[ $i + 1 ] ?? '';
			if ( isset( $con[ $x ] ) && 'ং' !== $x && 'ৎ' !== $x && ( isset( $con[ $next ] ) || '~' === $next ) ) {
				$out .= 'a';
			}
		}
	} else {
		$out = preg_replace(
			[ '/tch/', '/[cs]h/', '/ph/', '/ck/', '/c(?=[eiy])/', '/[cq]/', '/x/', '/z/', '/v/', '/([bdgjklmnprst])h/', '/ee/', '/oo/', '/([aeiou])y/', '/y/', '/[ow]/', '/^(.{3,})e$/u' ],
			[ 'ch', 's', 'f', 'k', 's', 'k', 'ks', 'j', 'b', '$1', 'i', 'u', '$1', 'i', 'a', '$1' ],
			$w
		);
	}
	return preg_replace( '/(.)\1+/u', '$1', $out );
}
function nr_apart( $a, $b ) {
	$n   = strlen( $b );
	$two = [];
	$one = range( 0, $n );
	for ( $i = 1; $i <= strlen( $a ); $i++ ) {
		$row = [ $i ];
		for ( $j = 1; $j <= $n; $j++ ) {
			$row[ $j ] = min( $one[ $j ] + 1, $row[ $j - 1 ] + 1, $one[ $j - 1 ] + ( $a[ $i - 1 ] === $b[ $j - 1 ] ? 0 : 1 ) );
			if ( $i > 1 && $j > 1 && $a[ $i - 1 ] === $b[ $j - 2 ] && $a[ $i - 2 ] === $b[ $j - 1 ] ) {
				$row[ $j ] = min( $row[ $j ], $two[ $j - 2 ] + 1 );
			}
		}
		$two = $one;
		$one = $row;
	}
	return $one[ $n ];
}
/** শব্দটা আর সেটা শুনতে কেমন। একই শব্দ অনেক পণ্যে থাকে, তাই একবারই হিসাব হয়। */
function nr_word( $r ) {
	static $kept = [];
	return $kept[ $r ] ?? ( $kept[ $r ] = [ (string) $r, nr_sound( (string) $r ) ] );
}
function nr_alike( $w, $x ) {
	list( $r, $a ) = $w;
	list( $y, $b ) = $x;
	if ( $r === $y ) {
		return 100;
	}
	if ( ctype_digit( $r ) ) {
		return ctype_digit( $y ) && 0 === strpos( $y, $r ) ? 40 : 0;
	}
	$n = strlen( $a );
	$m = strlen( $b );
	if ( $n > 1 && $a === $b ) {
		return 94;
	}
	if ( 0 === strpos( $y, $r ) ) {
		return 78;
	}
	$starts = $n && 0 === strpos( $b, $a );
	if ( $n > 2 && $starts ) {
		return 74;
	}
	if ( mb_strlen( $r ) > 3 && false !== strpos( $y, $r ) ) {
		return 72;
	}
	if ( $m > 2 && 0 === strpos( $a, $b ) && preg_match( '/^(e?r|ar|e|te|i|a|ta|ti|gula|e?s)$/', substr( $a, $m ) ) ) {
		return 80;
	}
	if ( $n > 1 && $starts ) {
		return 60;
	}
	if ( $n > 2 && $m > 2 && $a[0] === $b[0] ) {
		$d     = abs( $n - $m ) > 2 ? 9 : nr_apart( $a, $b );
		$bones = function ( $s ) {
			return $s[0] . preg_replace( '/[aeiou]/', '', substr( $s, 1 ) );
		};
		// ছোট শব্দে শুধু স্বরের ভুল মানা যায়, নইলে "fish" লিখলে "fig" আসত
		if ( 1 === $d && ( $n > 4 || $bones( $a ) === $bones( $b ) ) ) {
			return $n > 3 ? 60 : 40;
		}
		if ( ( 2 === $d && $n > 6 ) || ( $n > 4 && $m > $n && 1 === nr_apart( $a, substr( $b, 0, $n ) ) ) ) {
			return 50;
		}
		if ( strlen( $bones( $a ) ) > 2 && $bones( $a ) === $bones( $b ) ) {
			return 50;
		}
	}
	return 0;
}
/** একটা পণ্য কোন কোন শব্দে মেলে, আর নামটা কয় শব্দের। */
function nr_terms( $name, $more, $shelf ) {
	$n    = explode( ' ', nr_norm( $name ) );
	$seen = array_flip( $n );
	$out  = [];
	foreach ( $n as $w ) {
		$out[] = [ nr_word( $w ), 1 ];
	}
	for ( $i = 1; $i < count( $n ); $i++ ) {
		if ( ! preg_match( '/\d/', $n[ $i - 1 ] . $n[ $i ] ) ) {
			$out[] = [ nr_word( $n[ $i - 1 ] . $n[ $i ] ), 0.97 ];
		}
	}
	foreach ( [ [ $more, 0.9 ], [ $shelf, 0.88 ] ] as $x ) {
		foreach ( explode( ' ', nr_norm( $x[0] ) ) as $w ) {
			if ( '' !== $w && ! isset( $seen[ $w ] ) ) {
				$seen[ $w ] = 1;
				$out[]      = [ nr_word( $w ), $x[1] ];
			}
		}
	}
	return [ $out, count( $n ) ];
}
/** সবচেয়ে মেলে যেটা সেটা আগে, স্টকে নেই এমন পণ্য শেষে। */
function nr_find( $q ) {
	$words = array_filter( array_unique( explode( ' ', nr_norm( $q ) ) ), 'strlen' );
	$main  = array_filter( array_diff( $words, explode( ' ', NR_SMALL_WORDS ) ), function ( $w ) {
		return mb_strlen( $w ) > 1 || ctype_digit( $w );
	} );
	$words = array_map( 'nr_word', array_slice( $main ?: $words, 0, 8 ) );
	$items = nr_items();
	$cats  = nr_cats();
	$table = [];
	$sizes = [];
	$use   = [];
	foreach ( $items as $key => $i ) {
		list( $terms, $size ) = nr_terms( nr_item_label( $i ), nr_item_words( $i ), $cats[ $i['cat'] ]['name'] ?? '' );
		foreach ( $words as $k => $w ) {
			$top = 0;
			foreach ( $terms as $t ) {
				$top = max( $top, nr_alike( $w, $t[0] ) * $t[1] );
			}
			$table[ $key ][ $k ] = $top;
			if ( $top ) {
				$use[ $k ] = $k;
			}
		}
		$sizes[ $key ] = $size;
	}
	$rows = [];
	$most = 0;
	foreach ( $use ? $table : [] as $key => $row ) {
		$got = array_filter( array_intersect_key( $row, $use ) );
		if ( $got ) {
			$rows[ $key ] = [ count( $got ), ( array_sum( $got ) / count( $got ) + min( $got ) ) / 2 ];
			$most         = max( $most, count( $got ) );
		}
	}
	$rows = array_filter( $rows, function ( $r ) use ( $most ) {
		return $r[0] === $most;
	} );
	$best = $rows ? max( array_column( $rows, 1 ) ) : 0;
	$rows = array_filter( $rows, function ( $r ) use ( $best ) {
		return $r[1] >= $best * 0.84;
	} );
	$at   = array_flip( array_keys( $items ) );
	uksort( $rows, function ( $a, $b ) use ( $rows, $items, $sizes, $at ) {
		return [ $items[ $a ]['gone'] ? 1 : 0, round( $sizes[ $a ] / 5 - $rows[ $a ][1], 6 ), $at[ $a ] ] <=> [ $items[ $b ]['gone'] ? 1 : 0, round( $sizes[ $b ] / 5 - $rows[ $b ][1], 6 ), $at[ $b ] ];
	} );
	return array_replace( $rows, array_intersect_key( $items, $rows ) );
}
// পণ্য খুঁজে একটাই পেলে WooCommerce সোজা তার পেজে নেয়, সেটা নিজের খোঁজার নিয়মে চলুক
add_filter( 'woocommerce_redirect_single_search_result', '__return_false' );

/** তালিকায় যে নামটা দেখায়: সাইজ আলাদা কার্ড হলে সাইজসহ। */
function nr_item_label( $i ) {
	$s = $i['sizes'][ $i['pick'] ];
	return $i['name'] . ( $i['one'] && $s['label'] ? ', ' . $s['label'] : '' );
}
/** নাম ছাড়া আর যা লিখলে পণ্যটা আসে: দোকানদারের কীওয়ার্ড, আগে থেকে জানা বানান, আর একই জিনিসের অন্য ভাষার নাম। */
function nr_item_words( $i ) {
	$have = array_unique( array_filter( explode( ' ', nr_norm( $i['name'] . ' ' . $i['find'] ) ), 'strlen' ) );
	$own  = array_map( 'nr_word', $have );
	foreach ( NR_SAME_WORDS as $row ) {
		$row = explode( ' ', nr_norm( $row ) );
		foreach ( $row as $w ) {
			foreach ( $own as $x ) {
				$same = nr_alike( $x, nr_word( $w ) );
				// "মধুর" মানে মধু, কিন্তু "gura" মানে "gur" না
				if ( $same > 90 || ( 80 === $same && strlen( nr_word( $w )[1] ) > 3 ) ) {
					$have = array_merge( $have, $row );
					continue 3;
				}
			}
		}
	}
	return implode( ' ', array_unique( $have ) );
}

/* ── browser-এর তালিকা ── */
function nr_index_rows( $en ) {
	$cats = nr_cats();
	$was  = nr_en();
	nr_en( $en );
	if ( $en ) {
		nr_learn_shop();
	}
	$out = [];
	foreach ( nr_items() as $i ) {
		$s      = $i['sizes'][ $i['pick'] ];
		$prices = array_filter( array_map( function ( $x ) {
			return $x['in'] ? $x['price'] : null;
		}, $i['sizes'] ) );
		$pic    = nr_pic( $s );
		$cat    = $cats[ $i['cat'] ]['name'] ?? '';
		$label  = nr_item_label( $i );
		$least  = $prices ? nr_taka( min( $prices ) ) : '';
		$out[]  = [
			'n' => $en ? $i['en'] . ( $i['one'] && $s['label'] ? ', ' . nr_english( $s['label'] ) : '' ) : $label,
			'b' => $label, 'f' => nr_item_words( $i ), 's' => $cat, 'c' => $en ? nr_english( $cat ) : $cat,
			'u' => $en ? nr_en_url( $s['url'] ) : $s['url'], 'i' => $pic[0], 'cut' => $pic[3], 'w' => $i['warm'], 'g' => $i['gone'],
			'p' => $i['gone'] ? '' : ( ! $prices ? nr_t( 'দাম জেনে নিন', 'Ask for price' ) : ( count( $prices ) > 1 ? nr_t( "$least থেকে", "From $least" ) : $least ) ),
		];
	}
	nr_en( $was );
	return $out;
}
add_action( 'rest_api_init', function () {
	register_rest_route( 'nooriyah/v1', '/search', [
		'methods'             => 'GET',
		'permission_callback' => '__return_true',
		'callback'            => function ( $req ) {
			$r = new WP_REST_Response( nr_index_rows( 'en' === $req['lang'] && nr_has_english() ) );
			$r->header( 'Cache-Control', 'public, max-age=3600' );
			return $r;
		},
	] );
} );
/** তালিকাটা একটা তৈরি ফাইলে রাখা থাকে, তাই খোঁজা শুরু করলে WordPress চালু হওয়ার জন্য বসে থাকতে হয় না। রাখা না গেলে আগের মতো REST থেকে আসে। */
function nr_index_url() {
	$lang = nr_en() ? 'en' : 'bn';
	$rest = rest_url( 'nooriyah/v1/search?v=' . nr_catalog()['made'] . ( nr_en() ? '&lang=en' : '' ) );
	$name = 'search-' . substr( md5( NR_VER . filemtime( __FILE__ ) . nr_catalog()['made'] . home_url() ), 0, 12 ) . "-$lang.json";
	$file = nr_cache_dir() . "/$name";
	if ( ! is_file( $file ) ) {
		if ( ! wp_mkdir_p( nr_cache_dir() ) || false === @file_put_contents( "$file.tmp", wp_json_encode( nr_index_rows( nr_en() ), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES ), LOCK_EX ) || ! @rename( "$file.tmp", $file ) ) { // phpcs:ignore
			return [ '', $rest ];
		}
		foreach ( glob( nr_cache_dir() . "/search-*-$lang.json" ) ?: [] as $old ) {
			if ( $old !== $file && time() - filemtime( $old ) > DAY_IN_SECONDS ) {
				@unlink( $old ); // phpcs:ignore
			}
		}
	}
	return [ content_url( 'cache/nooriyah/' . $name ), $rest ];
}

/* ── পণ্যের Edit পেজে: ডান পাশে কীওয়ার্ডের ঘর ── */
add_action( 'add_meta_boxes_product', function () {
	add_meta_box( 'nr_find', 'সার্চ কীওয়ার্ড', function ( $post ) {
		$i = nr_item( $post->ID );
		echo '<p style="margin-top:0">ক্রেতা আর কী কী লিখে এটা খুঁজতে পারেন? বাংলা, English, Banglish যেভাবে খুশি লিখুন, কমা বা নতুন লাইন দিয়ে।</p>'
			. '<textarea name="_nooriyah_find" id="_nooriyah_find" rows="4" style="width:100%" placeholder="যেমন: khati modhu, raw honey, খাঁটি মধু">' . esc_textarea( (string) get_post_meta( $post->ID, '_nooriyah_find', true ) ) . '</textarea>'
			. '<p class="description">একই পণ্যের অন্য সাইজগুলোতেও এগুলো কাজ করে। কাছাকাছি ভুল বানান নিজে থেকেই ধরে।</p>'
			. ( $i ? '<p class="description"><b>এখনই যেগুলোতে আসে:</b> ' . esc_html( str_replace( ' ', ', ', nr_item_words( $i ) ) ) . '</p>' : '' );
	}, 'product', 'side', 'default' );
} );
