<?php
/**
 * সব পণ্যের ছোট তালিকা, একবার বানিয়ে জমা রাখা হয়।
 *
 * কার্ড, খোঁজা আর হোম এই তালিকা থেকে চলে, তাই প্রতি পেজে ৪৪টা পণ্য আলাদা করে খুলতে হয় না।
 * WooCommerce-এ দাম, স্টক, নাম বা ছবি বদলালে তালিকা নিজে থেকেই নতুন হয়।
 */
defined( 'ABSPATH' ) || exit;

function nr_catalog() {
	static $now = null;
	if ( null !== $now ) {
		return $now;
	}
	$now = get_option( 'nooriyah_catalog' );
	if ( ! is_array( $now ) || ( $now['ver'] ?? '' ) !== NR_VER || $now['made'] < time() - HOUR_IN_SECONDS || ( $now['day'] ?? '' ) !== current_time( 'Y-m-d' ) ) {
		$now = nr_build_catalog();
		update_option( 'nooriyah_catalog', $now, false );
	}
	return $now;
}
function nr_forget_catalog() {
	update_option( 'nooriyah_catalog', 0, false );
}
foreach ( [ 'woocommerce_new_product', 'woocommerce_update_product', 'woocommerce_new_product_variation', 'woocommerce_update_product_variation', 'woocommerce_product_set_stock_status', 'woocommerce_variation_set_stock_status', 'woocommerce_settings_saved', 'trashed_post', 'untrashed_post', 'deleted_post', 'edited_product_cat', 'created_product_cat', 'delete_product_cat', 'after_switch_theme', 'permalink_structure_changed' ] as $nr_hook ) {
	add_action( $nr_hook, 'nr_forget_catalog', 99, 0 );
}

/**
 * ডিজাইনের সাথে আসা তথ্য কি সত্যিই এই পণ্যের?
 * পণ্যের নম্বর মিললেও নাম আর ছবি দুটোই আলাদা হলে ধরে নিই এটা অন্য পণ্য।
 */
function nr_known_product( $p ) {
	$k = nr_known( 'products' )[ $p->get_id() ] ?? null;
	if ( ! $k ) {
		return null;
	}
	similar_text( $k['title'], $p->get_name(), $same );
	return $same > 45 || (int) $p->get_image_id() === $k['image'] ? $k : null;
}

/** "500 GM", "1 KG", "100 ML" থেকে "৫০০ গ্রাম", "১ কেজি", "১০০ মিলি" */
function nr_size_label( $s ) {
	$s = trim( wp_strip_all_tags( html_entity_decode( $s ) ) );
	$s = preg_replace_callback( '/(\d+(?:\.\d+)?)[\s-]*(kgs?|kilograms?|gms?|grams?|g|ml|liters?|litres?|ltr|l|pcs?|pieces?)\b/iu', function ( $m ) {
		$u = strtolower( $m[2] );
		$n = 'k' === $u[0] ? 'কেজি' : ( 'g' === $u[0] ? 'গ্রাম' : ( 'ml' === $u ? 'মিলি' : ( 'l' === $u[0] ? 'লিটার' : 'পিস' ) ) );
		return "$m[1] $n";
	}, $s );
	return nr_digits( $s );
}
/** সাজানোর জন্য সাইজের পরিমাণ। */
function nr_size_amount( $label ) {
	$s = strtr( $label, array_combine( [ '০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯' ], range( 0, 9 ) ) );
	return preg_match( '/(\d+(?:\.\d+)?)\s*(\S*)/u', $s, $m ) ? (float) $m[1] * ( preg_match( '/কেজি|লিটার/u', $m[2] ) ? 1000 : 1 ) : 0;
}

/** একটা সাইজ বা একটা সাধারণ পণ্য। */
function nr_size_row( $p, $label, $page ) {
	$price = $p->get_price();
	$was   = $p->get_regular_price();
	$pre   = nr_pre( $p );
	$price = '' === $price ? null : (float) wc_get_price_to_display( $p );
	$was   = '' === $was ? 0 : (float) wc_get_price_to_display( $p, [ 'price' => $was ] );
	return [
		'id'    => $p->get_id(),
		'page'  => $page,
		'label' => $label,
		'price' => $price,
		'was'   => null !== $price && $was > $price ? $was : 0,
		'in'    => ( null !== $pre || $p->is_in_stock() ) && $p->is_purchasable(),
		'pre'   => $pre,
		'ask'   => null === $price && $p->is_in_stock(),
		'image' => (int) $p->get_image_id(),
		'sku'   => $p->get_sku(),
		'title' => $p->get_name(),
	];
}

function nr_own_form( $item ) {
	return $item['plain'];
}

function nr_build_catalog( $ids = null ) {
	// তালিকাটা দুই ভাষার জন্য একটাই, তাই সবসময় বাংলায় বানানো
	$en       = nr_en();
	nr_en( false );
	$ids      = $ids ?: get_posts( [ 'post_type' => 'product', 'post_status' => 'publish', 'numberposts' => -1, 'fields' => 'ids', 'orderby' => [ 'menu_order' => 'ASC', 'date' => 'DESC' ] ] );
	$families = nr_known( 'families' );
	$cats     = nr_cats();
	$order    = array_flip( array_keys( $families ) );
	$items    = [];
	$map      = [];
	_prime_post_caches( $ids );
	foreach ( $ids as $id ) {
		$p = wc_get_product( $id );
		if ( ! $p ) {
			continue;
		}
		$k      = nr_known_product( $p );
		$fam    = $k ? $k['family'] : '';
		$typed  = trim( (string) $p->get_meta( '_nooriyah_family' ) );
		$simple = $p->is_type( 'simple' );
		$text   = $families[ $fam ] ?? [];
		// একই পণ্যের আলাদা আলাদা সাইজ এক কার্ডে
		$key    = $simple && ( $typed || ( $fam && ! empty( $k['size'] ) ) ) ? 'f:' . ( $typed && $typed !== ( $text['name'] ?? '' ) ? $typed : $fam ) : "p:$id";
		$sizes  = [];
		$plain  = $simple || $p->is_type( 'variable' );
		if ( $p->is_type( 'variable' ) ) {
			foreach ( $p->get_children() as $vid ) {
				$v = wc_get_product( $vid );
				if ( ! $v || ! $v->variation_is_visible() ) {
					continue;
				}
				$names = [];
				$attrs = $v->get_variation_attributes();
				foreach ( $attrs as $a => $val ) {
					$tax  = substr( $a, 10 );
					$term = taxonomy_exists( $tax ) ? get_term_by( 'slug', $val, $tax ) : null;
					$names[] = $term ? $term->name : $val;
				}
				$row            = nr_size_row( $v, nr_size_label( implode( ', ', array_filter( $names, 'strlen' ) ) ), $id );
				$row['attrs']   = $attrs;
				$row['title']   = $p->get_name();
				$row['image']   = (int) $v->get_image_id( 'edit' ) ?: $row['image'];
				// একের বেশি গুণ বা "যেকোনো" সাইজ হলে WooCommerce-এর নিজের ফর্ম চলে
				$plain          = $plain && 1 === count( $attrs ) && ! in_array( '', $attrs, true );
				$sizes[]        = $row;
			}
		} else {
			$label = trim( (string) $p->get_meta( '_nooriyah_size' ) ) ?: ( $k['size'] ?? '' );
			if ( ! $label && preg_match( '/[\d০-৯]+(?:\.\d+)?\s*(?:কেজি|গ্রাম|লিটার|মিলি|kg|gm?|ml|liter|litre)\b/iu', $p->get_name(), $m ) ) {
				$label = $m[0];
			}
			$sizes[] = nr_size_row( $p, nr_size_label( $label ), $id );
		}
		if ( ! $sizes ) {
			$sizes[] = nr_size_row( $p, '', $id );
		}
		$art = $k ? [ 'pic' => $k['pic'], 'high' => $k['high'], 'image' => $k['image'] ] : null;
		foreach ( $sizes as &$s ) {
			// দোকানের নিজের ছবি বদলালে নতুনটাই দেখায়, না বদলালে ডিজাইনের কাটা ছবি
			$s['art'] = $art && $s['image'] === $art['image'] ? [ $art['pic'], $art['high'] ] : null;
			$s['url'] = get_permalink( $id );
		}
		unset( $s );
		$map[ $id ] = $key;
		$slugs      = wp_list_pluck( get_the_terms( $id, 'product_cat' ) ?: [], 'slug' );
		$mine       = array_values( array_intersect( array_keys( $cats ), $slugs ) );
		$lab        = $p->get_meta( '_nooriyah_lab' );
		$own        = [
			'cats'   => $mine,
			'cat'    => $mine[0] ?? '',
			'slugs'  => $slugs,
			'warm'   => ! empty( $cats[ $mine[0] ?? '' ]['warm'] ),
			'lab'    => $lab ? 'yes' === $lab : ! empty( $text['lab'] ),
			'find'   => trim( ( $text['find'] ?? '' ) . ' ' . ( $text['en'] ?? '' ) . ' ' . $p->get_name() . ' ' . $p->get_meta( '_nooriyah_find' ) . ' ' . $p->get_meta( '_nooriyah_en_name' ) ),
			'hidden' => 'hidden' === $p->get_catalog_visibility(),
			'sales'  => (int) $p->get_total_sales(),
		];
		if ( isset( $items[ $key ] ) ) {
			$items[ $key ]['each'][ $id ] = $own;
			$items[ $key ]['sizes']  = array_merge( $items[ $key ]['sizes'], $sizes );
			$items[ $key ]['sales'] += (int) $p->get_total_sales();
			$items[ $key ]['one']    = false;
			continue;
		}
		$name  = 'f:' === substr( $key, 0, 2 ) ? ( $typed ?: $text['name'] ) : ( $k && $k['title'] === $p->get_name() ? $text['name'] : $p->get_name() );
		$facts = [];
		foreach ( array_keys( nr_fact_names() ) as $f ) {
			$v = trim( (string) $p->get_meta( "_nooriyah_$f" ) );
			$facts[ $f ] = '-' === $v ? '' : ( $v ?: ( $text['facts'][ $f ] ?? '' ) );
		}
		$short = trim( wp_strip_all_tags( $p->get_short_description() ) ) ?: ( $text['short'] ?? '' );
		$in_en = trim( (string) $p->get_meta( '_nooriyah_en_name' ) ) ?: nr_english( $name );
		$about = trim( (string) $p->get_meta( '_nooriyah_en_short' ) ) ?: nr_english( $short );
		$items[ $key ] = [
			'key'    => $key,
			'type'   => $p->get_type(),
			'plain'  => $plain,
			'name'   => $name,
			'short'  => $short,
			'en'     => nr_isbn( $in_en ) ? ( $text['en'] ?? $in_en ) : $in_en,
			'en_short' => nr_isbn( $about ) && ! empty( $text['short'] ) ? nr_english( $text['short'] ) : $about,
			'facts'  => array_filter( $facts ),
			'faq'    => $text['faq'] ?? [],
			'want'   => $text['pick'] ?? '',
			'preset' => $p->is_type( 'variable' ) ? $p->get_default_attributes() : [],
			'rank'   => $order[ $fam ] ?? 999,
			'sizes'  => $sizes,
			'one'    => true,
			'each'   => [ $id => $own ],
		] + $own;
	}
	foreach ( $items as &$item ) {
		usort( $item['sizes'], function ( $a, $b ) {
			return nr_size_amount( $a['label'] ) <=> nr_size_amount( $b['label'] );
		} );
		$item['one']  = 1 === count( $item['sizes'] );
		$item['pick'] = nr_pick( $item );
		$item['gone'] = ! array_filter( $item['sizes'], function ( $s ) {
			return $s['in'] || $s['ask'];
		} );
	}
	unset( $item );
	// WooCommerce-এ যেটা আলাদা পণ্য, দোকানেও সেটা আলাদা কার্ড। পণ্যের পেজে অন্য সাইজের লিংক থাকে।
	$cards = [];
	foreach ( $items as $key => $item ) {
		$each = $item['each'];
		unset( $items[ $key ]['each'], $item['each'], $item['facts'], $item['faq'] );
		foreach ( count( $each ) > 1 ? $item['sizes'] : [ null ] as $s ) {
			$card = $s ? array_merge( $item, $each[ $s['page'] ], [ 'key' => "p:{$s['page']}", 'sizes' => [ $s ], 'one' => true, 'pick' => 0, 'gone' => ! $s['in'] && ! $s['ask'] ] ) : $item;

			$cards[ $card['key'] ] = $card + [ 'fam' => $key, 'nth' => count( $cards ) ];
		}
	}
	uasort( $cards, function ( $a, $b ) {
		return [ $a['gone'], $a['rank'], $a['nth'] ] <=> [ $b['gone'], $b['rank'], $b['nth'] ];
	} );
	nr_en( $en );
	return [ 'ver' => NR_VER, 'made' => time(), 'day' => current_time( 'Y-m-d' ), 'items' => $items, 'cards' => $cards, 'map' => $map ];
}

/** কার্ডে কোন সাইজ দেখাবে: WooCommerce-এর default, না হলে ডিজাইনের পছন্দ, না হলে স্টকে থাকা প্রথমটা। */
function nr_pick( $item ) {
	// হাতে থাকা সাইজ আগে, সব সাইজই প্রি-অর্ডারে থাকলে তবে সেগুলো
	foreach ( [ false, true ] as $pre ) {
		$first = null;
		foreach ( $item['sizes'] as $i => $s ) {
			if ( ! $s['in'] || $pre !== isset( $s['pre'] ) ) {
				continue;
			}
			$first = null === $first ? $i : $first;
			$match = $item['preset'] ? ! array_filter( $item['preset'], function ( $v, $a ) use ( $s ) {
				return ( $s['attrs'][ "attribute_$a" ] ?? '' ) !== $v;
			}, ARRAY_FILTER_USE_BOTH ) : $s['label'] === $item['want'];
			if ( $match ) {
				return $i;
			}
		}
		if ( null !== $first ) {
			return $first;
		}
	}
	return 0;
}

/** পণ্যের নম্বর (বা সাইজের নম্বর) থেকে তার কার্ড। 'at' হলো ওই পণ্যের সাইজ। */
function nr_item( $id ) {
	$c   = nr_catalog();
	$id  = (int) $id;
	$key = $c['map'][ $id ] ?? ( $c['map'][ (int) wp_get_post_parent_id( $id ) ] ?? null );
	if ( ! $key && 'product' === get_post_type( $id ) ) {
		// খসড়া বা এইমাত্র ছাড়া পণ্য
		$c   = nr_build_catalog( [ $id ] );
		$key = $c['map'][ $id ] ?? null;
	}
	if ( ! $key || empty( $c['items'][ $key ] ) ) {
		return null;
	}
	$item       = $c['items'][ $key ];
	$item['at'] = $item['pick'];
	foreach ( $item['sizes'] as $i => $s ) {
		if ( $s['id'] === $id || ( 'simple' === $item['type'] && $s['page'] === $id ) ) {
			$item['at'] = $i;
		}
	}
	return $item;
}

/** ক্যাটাগরি, ডিজাইনের ক্রমে। WooCommerce-এ নাম বদলালে নতুন নামই দেখায়। */
function nr_cats() {
	static $out = null;
	if ( null !== $out ) {
		return $out;
	}
	$out   = [];
	$terms = get_terms( [ 'taxonomy' => 'product_cat', 'hide_empty' => true, 'parent' => 0 ] );
	$terms = is_array( $terms ) ? array_column( $terms, null, 'slug' ) : [];
	$known = nr_known( 'cats' );
	foreach ( array_keys( $known + $terms ) as $slug ) {
		$t = $terms[ $slug ] ?? null;
		// অফার আলাদা তাক নয়, সেখানকার পণ্য নিজের তাকেই আছে। WooCommerce-এর default তাক সাধারণত "Uncategorized",
		// তবে মধুর মতো চেনা কোনো তাক default করা থাকলে সেটা দোকানেরই তাক
		if ( ! $t || in_array( $slug, [ 'uncategorized', 'offers', 'offer' ], true ) || ( ! isset( $known[ $slug ] ) && (int) get_option( 'default_product_cat' ) === $t->term_id ) ) {
			continue;
		}
		$k            = $known[ $slug ] ?? [];
		$out[ $slug ] = [
			'id'    => $t->term_id,
			'name'  => $k && html_entity_decode( $t->name ) === $k['was'] ? $k['name'] : html_entity_decode( $t->name ),
			'line'  => trim( wp_strip_all_tags( $t->description ) ) ?: ( $k['line'] ?? '' ),
			'pic'   => $k['pic'] ?? '',
			'image' => (int) get_term_meta( $t->term_id, 'thumbnail_id', true ),
			'warm'  => ! empty( $k['warm'] ),
			'url'   => get_term_link( $t ),
		];
	}
	return $out;
}

/** শর্ত মেনে পণ্যের কার্ড। $cats খালি মানে সব। */
function nr_items( $cats = [], $limit = 0, $skip = [], $popular = false, $gone = true ) {
	$out = [];
	foreach ( nr_catalog()['cards'] as $key => $item ) {
		if ( $item['hidden'] || isset( $skip[ $key ] ) || isset( $skip[ $item['fam'] ] ) || ( ! $gone && $item['gone'] ) || ( $cats && ! array_intersect( $cats, $item['slugs'] ) ) ) {
			continue;
		}
		$out[ $key ] = $item;
	}
	if ( $popular ) {
		uasort( $out, function ( $a, $b ) {
			return [ $a['gone'], $b['sales'], $a['rank'], $a['nth'] ] <=> [ $b['gone'], $a['sales'], $b['rank'], $b['nth'] ];
		} );
	}
	return $limit ? array_slice( $out, 0, $limit, true ) : $out;
}
/** একই জিনিসের কয়েক সাইজ থাকলে শুধু প্রথমটা: "সাথে নিতে পারেন"-এর মতো ছোট জায়গায়। */
function nr_one_each( $cards ) {
	$seen = [];
	return array_filter( $cards, function ( $i ) use ( &$seen ) {
		$new                = empty( $seen[ $i['fam'] ] );
		$seen[ $i['fam'] ] = true;
		return $new;
	} );
}
/** এই পণ্যটার নিজের কার্ড। */
function nr_card_of( $id ) {
	return nr_catalog()['cards'][ "p:$id" ] ?? nr_item( $id );
}
/** পরীক্ষাটা জিনিসের, সাইজের না: একই মধুর তিন সাইজ একবারই গোনা। */
function nr_tested() {
	return nr_one_each( array_filter( nr_items(), function ( $i ) {
		return $i['lab'];
	} ) );
}

/** পণ্যের পেজের "যা জেনে কিনবেন" ঘরগুলো। */
function nr_fact_names() {
	return [ 'source' => 'কোথা থেকে', 'taste' => 'স্বাদ ও রং', 'use' => 'ব্যবহার', 'keep' => 'রাখার নিয়ম', 'normal' => 'যা স্বাভাবিক', 'warn' => 'সাবধান' ];
}

/** ছবি: [ঠিকানা, চওড়া, উঁচু, কাটা ছবি কি না, তাকে কতটা উঁচু] */
function nr_pic( $size, $big = false ) {
	if ( $size['art'] ) {
		$name = $size['art'][0] . ( $big ? '' : '-s' );
		$wh   = nr_known( 'pics' )[ $name ];
		return [ NR_URI . "/assets/img/$name.webp", $wh[0], $wh[1], true, $size['art'][1] ];
	}
	$src = $size['image'] ? wp_get_attachment_image_src( $size['image'], $big ? 'woocommerce_single' : 'woocommerce_thumbnail' ) : null;
	return $src ? [ $src[0], $src[1], $src[2], false, 100 ] : [ wc_placeholder_img_src( $big ? 'woocommerce_single' : 'woocommerce_thumbnail' ), 430, 430, false, 100 ];
}

/** খোঁজার তালিকা: বোতাম চাপলে তবেই আসে, তাই পেজ ভারী হয় না। */
add_action( 'rest_api_init', function () {
	register_rest_route( 'nooriyah/v1', '/search', [
		'methods'             => 'GET',
		'permission_callback' => '__return_true',
		'callback'            => function ( $req ) {
			$cats = nr_cats();
			$en   = 'en' === $req['lang'] && nr_has_english();
			nr_en( $en );
			if ( $en ) {
				nr_learn_shop();
			}
			$out  = [];
			foreach ( nr_items() as $i ) {
				$s      = $i['sizes'][ $i['pick'] ];
				$prices = array_filter( array_map( function ( $x ) {
					return $x['in'] ? $x['price'] : null;
				}, $i['sizes'] ) );
				$pic   = nr_pic( $s );
				$size  = $i['one'] && $s['label'] ? ', ' . ( $en ? nr_english( $s['label'] ) : $s['label'] ) : '';
				$out[] = [
					'n' => ( $en ? $i['en'] : $i['name'] ) . $size, 'f' => $en ? "{$i['find']} {$i['name']}" : $i['find'], 'c' => $en ? nr_english( $cats[ $i['cat'] ]['name'] ?? '' ) : ( $cats[ $i['cat'] ]['name'] ?? '' ), 'u' => $en ? nr_en_url( $s['url'] ) : $s['url'], 'i' => $pic[0], 'cut' => $pic[3], 'w' => $i['warm'],
					'p' => $i['gone'] ? '' : ( ! $prices ? nr_t( 'দাম জেনে নিন', 'Ask for price' ) : ( count( $prices ) > 1 ? nr_t( nr_taka( min( $prices ) ) . ' থেকে', 'From ' . nr_taka( min( $prices ) ) ) : nr_taka( min( $prices ) ) ) ), 'g' => $i['gone'],
				];
			}
			nr_en( false );
			$r = new WP_REST_Response( $out );
			$r->header( 'Cache-Control', 'public, max-age=3600' );
			return $r;
		},
	] );
} );
