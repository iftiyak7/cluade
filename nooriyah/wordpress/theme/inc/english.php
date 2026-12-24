<?php
/**
 * English ভার্সন: যেকোনো পেজের ঠিকানায় /en/ বসালে একই পেজ English-এ।
 *
 * আলাদা পেজ বা পণ্য বানাতে হয় না। তৈরি হওয়া পেজের প্রতিটা লেখা অভিধানে (inc/words.php) খুঁজে বদলে দেওয়া হয়,
 * তাই দাম, স্টক আর অর্ডার দুই ভাষায় একই। অভিধানে না থাকলে লেখাটা বাংলাতেই থাকে।
 * নিয়মগুলো ../../../src/english.mjs-এর মতোই। একটা বদলালে অন্যটাও বদলাতে হবে।
 */
defined( 'ABSPATH' ) || exit;

/** এখন English পেজ তৈরি হচ্ছে কি না। */
function nr_en( $set = null ) {
	static $on = false;
	if ( null !== $set ) {
		$on = (bool) $set;
	}
	return $on;
}
/** English চালু করা যায় কি না: Customizer-এ বন্ধ করা নেই, লিংকগুলো সুন্দর ঠিকানায় আছে, আর অন্য অনুবাদ প্লাগইন /en/ চালাচ্ছে না। */
function nr_has_english() {
	static $has = null;
	return $has = $has ?? ( nr_opt( 'english' ) && get_option( 'permalink_structure' ) && ! nr_translator() );
}
function nr_translator() {
	return class_exists( 'TRP_Translate_Press' ) ? 'TranslatePress' : ( defined( 'ICL_SITEPRESS_VERSION' ) ? 'WPML' : ( defined( 'POLYLANG_VERSION' ) ? 'Polylang' : '' ) );
}
function nr_home_path() {
	return rtrim( (string) wp_parse_url( get_option( 'home' ), PHP_URL_PATH ), '/' );
}
function nr_isbn( $s ) {
	return 1 === preg_match( '/[\x{0980}-\x{09F2}\x{09F4}-\x{09FE}]/u', (string) $s ); // ৳ চিহ্ন দুই ভাষাতেই থাকে
}
function nr_ascii( $s ) {
	return strtr( (string) $s, [ '০' => '0', '১' => '1', '২' => '2', '৩' => '3', '৪' => '4', '৫' => '5', '৬' => '6', '৭' => '7', '৮' => '8', '৯' => '9' ] );
}

/* ── কোন ঠিকানা English ── */
if ( nr_has_english() && ( ! is_admin() || wp_doing_ajax() ) ) {
	$nr_uri = (string) ( $_SERVER['REQUEST_URI'] ?? '' ); // phpcs:ignore
	$nr_re  = '~^(' . preg_quote( nr_home_path(), '~' ) . ')/en(?=[/?#]|$)~';
	if ( wp_doing_ajax() ) {
		// ব্যাগের প্লাগইন admin-ajax.php ডাকলে কোন পেজ থেকে ডেকেছে সেটা দেখা
		nr_en( preg_match( $nr_re, (string) wp_parse_url( (string) wp_get_raw_referer(), PHP_URL_PATH ) ) );
	} elseif ( preg_match( $nr_re, $nr_uri ) ) {
		nr_en( true );
		// WordPress-এর কাছে এটা সেই একই বাংলা পেজ, তাই ঠিকানা, SEO আর পেজের তথ্যে কিছু বদলায় না
		$nr_uri = preg_replace( $nr_re, '$1', $nr_uri );
		$_SERVER['REQUEST_URI'] = '/' === substr( $nr_uri, strlen( nr_home_path() ), 1 ) ? $nr_uri : nr_home_path() . '/' . substr( $nr_uri, strlen( nr_home_path() ) );
		// কোনো কোনো সার্ভার ঠিকানাটা এখানেও দেয়, আর WordPress এটাই আগে দেখে
		if ( ! empty( $_SERVER['PATH_INFO'] ) ) {
			$_SERVER['PATH_INFO'] = preg_replace( '~^/en(?=/|$)~', '', $_SERVER['PATH_INFO'] ) ?: '/'; // phpcs:ignore
		}
	}
	unset( $nr_uri, $nr_re );
}

/** একই সাইটের পেজের ঠিকানা English-এ। ছবি, admin আর বাইরের লিংক যেমন আছে তেমনই থাকে। */
function nr_en_url( $url ) {
	static $re = null;
	if ( null === $re ) {
		$host = preg_replace( '~^https?:~', '', untrailingslashit( preg_replace( '~^(https?://[^/]+).*$~', '$1', get_option( 'home' ) ) ) );
		$re   = '~^((?:(?:https?:)?' . preg_quote( $host, '~' ) . ')?' . preg_quote( nr_home_path(), '~' ) . ')(/[^/].*|/|[?\#].*|)$~s';
	}
	$url = (string) $url;
	if ( '' === $url || ! preg_match( $re, $url, $m ) || ( '' === $m[1] && '/' !== ( $m[2][0] ?? '' ) ) ) {
		return $url;
	}
	if ( preg_match( '~^/(?:en(?:[/?\#]|$)|wp-[a-z]|xmlrpc|(?:.*/)?feed/?(?:[?\#]|$))|^[^?\#]*\.(?!html?\b|php\b)[a-z0-9]{2,5}(?:[?\#]|$)~i', $m[2] ) ) {
		return $url;
	}
	return $m[1] . '/en' . ( '/' === ( $m[2][0] ?? '' ) ? '' : '/' ) . $m[2];
}

/** এই পেজটাই অন্য ভাষায়। বিজ্ঞাপনের লেজ (fbclid, utm) বাদ, খোঁজা আর অর্ডারের তথ্য থাকে। */
function nr_other_url( $en ) {
	$uri  = (string) ( $_SERVER['REQUEST_URI'] ?? '/' ); // phpcs:ignore
	$path = strtok( $uri, '?' );
	$keep = is_search() || ( function_exists( 'is_checkout' ) && ( is_checkout() || is_account_page() ) );
	$q    = $keep ? (string) wp_parse_url( $uri, PHP_URL_QUERY ) : '';
	$url  = preg_replace( '~^(https?://[^/]+).*$~', '$1', get_option( 'home' ) ) . $path . ( $q ? "?$q" : '' );
	return $en ? nr_en_url( $url ) : $url;
}
/** ভাষা বদলানোর লিংক। */
function nr_lang_link( $class = '', $tail = '' ) {
	if ( ! nr_has_english() ) {
		return '';
	}
	$to   = nr_en() ? 'bn' : 'en';
	$name = nr_en() ? 'বাংলা' : ( $class ? '<span class="full">English</span><span class="tiny" aria-hidden="true">EN</span>' : 'English' );
	return '<a' . ( $class ? " class=\"$class\"" : '' ) . ' href="' . esc_url( nr_other_url( ! nr_en() ) ) . "\" lang=\"$to\" hreflang=\"$to\"" . ( nr_en() || ! $class ? '' : ' aria-label="English"' ) . ">$name$tail</a>";
}
/** Google-কে বলা যে একই পেজ দুই ভাষায় আছে। */
add_action( 'wp_head', function () {
	if ( ! nr_has_english() || is_404() || is_search() || is_singular( 'post' ) || is_home() || is_date() || is_author() || ( function_exists( 'is_cart' ) && nr_needs_woo_js() ) ) {
		return;
	}
	foreach ( [ 'bn' => false, 'en' => true, 'x-default' => false ] as $lang => $en ) {
		echo '<link rel="alternate" hreflang="' . esc_attr( $lang ) . '" href="' . esc_url( nr_other_url( $en ) ) . "\">\n";
	}
}, 3 );
add_filter( 'wp_speculation_rules_href_exclude_paths', function ( $paths ) {
	return array_merge( $paths, array_map( function ( $p ) {
		return '/en' . $p;
	}, array_filter( $paths, function ( $p ) {
		return '/' === $p[0] && 0 !== strpos( $p, '/wp-' );
	} ) ) );
}, 20 );

/* ── অভিধান ── */

/** একই লেখা দুইভাবে টাইপ করা থাকলেও (ড় বা ড+়, “ ” বা " ") যেন মেলে। */
function nr_same( $s ) {
	$s = strtr( (string) $s, [
		"\u{09DC}" => "\u{09A1}\u{09BC}", "\u{09DD}" => "\u{09A2}\u{09BC}", "\u{09DF}" => "\u{09AF}\u{09BC}",
		"\u{09C7}\u{09BE}" => "\u{09CB}", "\u{09C7}\u{09D7}" => "\u{09CC}",
		"\u{200B}" => '', "\u{200C}" => '', "\u{200D}" => '', "\u{FEFF}" => '',
		"\u{2018}" => "'", "\u{2019}" => "'", "\u{201C}" => '"', "\u{201D}" => '"', "\u{2013}" => '-', "\u{2014}" => '-', "\u{2026}" => '...',
	] );
	return trim( preg_replace( '/[\s\x{00A0}]+/u', ' ', $s ) ?? $s );
}
/**
 * words: ডিজাইনের লেখা, সংখ্যা # দিয়ে, তাই দাম বদলালেও মেলে। shapes: {} মানে যেকোনো কিছু।
 * own: দোকানদারের নিজের লাইন আর পণ্যের নাম, হুবহু মিললে।
 */
function nr_dict( $more = null ) {
	static $d = null;
	if ( null === $d ) {
		$d        = require NR_DIR . '/inc/words.php';
		$d['own'] = nr_lines( get_option( 'nooriyah_english', '' ) );
		$d['names'] = [];
		$d['re']  = [];
		foreach ( $d['shapes'] as $x ) {
			$d['re'][] = [ '~^' . implode( '(.+?)', array_map( function ( $p ) {
				return preg_quote( $p, '~' );
			}, explode( '{}', $x[0] ) ) ) . '$~su', $x[1] ];
		}
	}
	if ( $more ) {
		$d['own']  += $more;
		$d['names'] = $more;
	}
	return $d;
}
/** "বাংলা = English" লাইনগুলো। */
function nr_lines( $text ) {
	$out = [];
	foreach ( preg_split( '/\R/u', (string) $text ) as $line ) {
		$x = explode( ' = ', trim( $line ), 2 );
		if ( 2 === count( $x ) && '' !== trim( $x[0] ) && '' !== trim( $x[1] ) ) {
			$out[ nr_same( $x[0] ) ] = trim( $x[1] );
		}
	}
	return $out;
}

/** English, না পেলে বাংলাটাই। */
function nr_english( $text ) {
	$text = (string) $text;
	if ( ! nr_isbn( $text ) ) {
		return $text;
	}
	$num = '/[০-৯0-9]+(?:[.,:][০-৯0-9]+)*/u';
	$d   = nr_dict();
	$s   = nr_same( $text );
	if ( isset( $d['own'][ $s ] ) ) {
		return $d['own'][ $s ];
	}
	preg_match_all( $num, $s, $nums );
	$hit = $d['words'][ preg_replace( $num, '#', $s ) ] ?? null;
	if ( null !== $hit ) {
		return preg_replace_callback( '/\{#(\d+)\}/', function ( $m ) use ( $nums ) {
			return nr_ascii( $nums[0][ $m[1] ] ?? '' );
		}, $hit );
	}
	$plain = nr_ascii( $s );
	if ( ! nr_isbn( $plain ) ) {
		return $plain;
	}
	foreach ( $d['re'] as $x ) {
		if ( ! preg_match( $x[0], $s, $m ) ) {
			continue;
		}
		$got = array_map( 'nr_english', array_slice( $m, 1 ) );
		if ( array_filter( $got, 'nr_isbn' ) ) {
			continue;
		}
		$i   = 0;
		$out = preg_replace_callback( '/\{(\d?)\}/', function ( $m ) use ( $got, &$i ) {
			return $got[ '' === $m[1] ? $i++ : $m[1] - 1 ] ?? '';
		}, $x[1] );
		return '{' === $x[1][0] ? ucfirst( $out ) : $out;
	}
	$parts = explode( ', ', $s );
	if ( count( $parts ) > 1 ) {
		$parts = array_map( 'nr_english', $parts );
		if ( ! array_filter( $parts, 'nr_isbn' ) ) {
			return implode( ', ', $parts );
		}
	}
	// লেখার ভেতরে পণ্যের নাম থাকলে (যেমন "… has been added to your cart")
	if ( $d['names'] ) {
		$swap = nr_ascii( strtr( $s, $d['names'] ) );
		if ( ! nr_isbn( $swap ) ) {
			return $swap;
		}
	}
	return $text;
}
/** ছোট লেখা, দুই ভাষায় একসাথে। */
function nr_t( $bangla, $english ) {
	return nr_en() ? $english : $bangla;
}

/** দোকানের পণ্য আর তাকের নামগুলো অভিধানে যোগ করা। */
function nr_learn_shop() {
	static $done = false;
	if ( $done || ! function_exists( 'nr_catalog' ) ) {
		return;
	}
	$done = true;
	$more = [];
	$add  = function ( $bangla, $english ) use ( &$more ) {
		if ( nr_isbn( $bangla ) && '' !== $english && ! nr_isbn( $english ) ) {
			$more[ nr_same( $bangla ) ] = $english;
		}
	};
	foreach ( nr_catalog()['items'] as $i ) {
		$add( $i['name'], $i['en'] );
		$add( $i['short'], $i['en_short'] );
		foreach ( $i['sizes'] as $s ) {
			$size = nr_english( $s['label'] );
			$add( $s['title'], $i['en'] . ( $i['one'] || 'simple' !== $i['type'] || '' === $size || nr_isbn( $size ) ? '' : ", $size" ) );
		}
	}
	$known = nr_known( 'cats' );
	foreach ( nr_cats() as $slug => $c ) {
		if ( isset( $known[ $slug ] ) ) {
			$add( $known[ $slug ]['was'], nr_english( $known[ $slug ]['name'] ) );
			$add( $c['line'], nr_english( $c['line'] ) === $c['line'] ? nr_english( $known[ $slug ]['line'] ) : nr_english( $c['line'] ) );
		}
	}
	nr_dict( $more );
}

/* ── পুরো পেজ ── */
function nr_english_html( $html, &$left = null ) {
	$one = function ( $raw ) use ( &$left ) {
		if ( ! nr_isbn( $raw ) ) {
			return '।' === trim( $raw ) ? '.' : $raw; // লিংকের পরের একলা দাঁড়ি
		}
		$text = html_entity_decode( $raw, ENT_QUOTES | ENT_HTML5, 'UTF-8' );
		$out  = nr_english( $text );
		if ( nr_isbn( $out ) ) {
			$left[ nr_same( $text ) ] = 1;
			return $raw;
		}
		preg_match( '/^((?:\s|\x{00A0}|&nbsp;)*).*?((?:\s|\x{00A0}|&nbsp;)*)$/su', $raw, $m );
		return ( $m[1] ?? '' ) . htmlspecialchars( trim( $out ), ENT_QUOTES, 'UTF-8' ) . ( $m[2] ?? '' );
	};
	$tag = function ( $t ) use ( $one ) {
		if ( nr_isbn( $t ) ) {
			$submit = preg_match( '~^<input\b[^>]*type=["\']submit~i', $t ) ? '|value' : '';
			$t      = preg_replace_callback( '~(\s(?:alt|aria-label|aria-roledescription|placeholder|title|content|data-l|data-name|data-label|data-title|data-value' . $submit . ')=)(["\'])(.*?)\2~s', function ( $a ) use ( $one ) {
				return $a[1] . $a[2] . $one( $a[3] ) . $a[2];
			}, $t );
		}
		if ( preg_match( '~^<a\b~i', $t ) && false !== strpos( $t, '//wa.me/' ) ) {
			return preg_replace_callback( '~(//wa\.me/\d+\?text=)([^"\'&]*)~', function ( $a ) {
				return $a[1] . rawurlencode( implode( "\n", array_map( 'nr_english', explode( "\n", rawurldecode( $a[2] ) ) ) ) );
			}, $t );
		}
		if ( preg_match( '~^<(?:a|form|area)\b|^<link\b[^>]*rel=["\'](?:canonical|next|prev)["\']|^<meta\b[^>]*property=["\']og:url["\']~i', $t ) && false === strpos( $t, 'hreflang=' ) ) {
			$t = preg_replace_callback( '~(\s(?:href|action|content)=)(["\'])(.*?)\2~s', function ( $a ) {
				$was = html_entity_decode( $a[3], ENT_QUOTES | ENT_HTML5, 'UTF-8' );
				$to  = nr_en_url( $was );
				return $to === $was ? $a[0] : $a[1] . $a[2] . esc_attr( $to ) . $a[2];
			}, $t );
		}
		return $t;
	};
	$out = preg_replace_callback( '~<(script|style|textarea)\b[^>]*>.*?</\1\s*>|<!--.*?-->|<[a-z/!?](?:[^>"\']++|"[^"]*"|\'[^\']*\')*+>|<[^>]*>|[^<]+~is', function ( $m ) use ( $one, $tag ) {
		$t = $m[0];
		if ( '<' !== $t[0] ) {
			return $one( $t );
		}
		if ( 'textarea' === strtolower( $m[1] ?? '' ) ) {
			// ক্রেতার নিজের লেখা যেমন আছে তেমনই থাকে
			$at = strpos( $t, '>' ) + 1;
			return $tag( substr( $t, 0, $at ) ) . substr( $t, $at );
		}
		if ( ! empty( $m[1] ) ) {
			return preg_match( '~^(<script[^>]*application/ld\+json[^>]*>)(.*)(</script\s*>)$~is', $t, $x ) ? $x[1] . nr_english_json( $x[2], false ) . $x[3] : $t;
		}
		return 0 === strpos( $t, '<!--' ) || 0 === strpos( $t, '</' ) ? $t : $tag( $t );
	}, $html );
	return null === $out ? $html : $out;
}
/** JSON-এর ভেতরের লেখা: Google-এর তথ্য, আর ব্যাগ ও চেকআউট বদলালে WooCommerce যা পাঠায়। */
function nr_english_json( $json, $html = true ) {
	$data = json_decode( $json );
	if ( ! is_object( $data ) && ! is_array( $data ) ) {
		return $json;
	}
	$walk = function ( $v ) use ( &$walk, $html ) {
		if ( is_string( $v ) ) {
			return $html && false !== strpos( $v, '<' ) ? nr_english_html( $v ) : nr_english( $v );
		}
		if ( is_array( $v ) ) {
			return array_map( $walk, $v );
		}
		if ( is_object( $v ) ) {
			foreach ( get_object_vars( $v ) as $k => $x ) {
				$v->$k = $walk( $x );
			}
		}
		return $v;
	};
	return wp_json_encode( $walk( $data ), $html ? 0 : JSON_HEX_TAG | JSON_UNESCAPED_UNICODE );
}

/** Google-এর ফলাফলে শিরোনাম আর বর্ণনা যেন বাংলা থেকে না যায়: না মিললে পেজের নিজের English শিরোনাম। */
function nr_english_head( $html ) {
	$cut = stripos( $html, '</head>' );
	if ( ! $cut ) {
		return $html;
	}
	$head = substr( $html, 0, $cut );
	$body = substr( $html, $cut );
	$text = function ( $re ) use ( $body ) {
		$t = preg_match( $re, $body, $m ) ? trim( preg_replace( '/\s+/u', ' ', wp_strip_all_tags( $m[1] ) ) ) : '';
		return $t && ! nr_isbn( $t ) ? str_replace( '"', '&quot;', $t ) : '';
	};
	$h1 = $text( '~<h1\b[^>]*>(.*?)</h1>~is' );
	if ( $h1 ) {
		$head = preg_replace_callback( '~(<title[^>]*>)(.*?)(</title>)~is', function ( $m ) use ( $h1 ) {
			return nr_isbn( $m[2] ) ? "$m[1]$h1 | NOORIYAH$m[3]" : $m[0];
		}, $head, 1 );
	}
	$about = $text( '~<main\b.*?<p\b[^>]*>(.*?)</p>~is' );
	$head  = preg_replace_callback( '~<meta\b[^>]*(?:name|property)=["\']([a-z:]+)["\'][^>]*>\s*~i', function ( $m ) use ( $h1, $about ) {
		if ( 'og:locale' === $m[1] ) {
			return preg_replace( '~content=(["\']).*?\1~s', 'content="en_US"', $m[0] );
		}
		if ( ! nr_isbn( $m[0] ) ) {
			return $m[0];
		}
		$to = preg_match( '~title$~', $m[1] ) ? $h1 : ( preg_match( '~description$~', $m[1] ) ? $about : null );
		return null === $to ? $m[0] : ( $to ? preg_replace( '~content=(["\']).*?\1~s', 'content="' . addcslashes( $to, '\\$' ) . '"', $m[0] ) : '' );
	}, $head );
	return $head . $body;
}

if ( nr_en() ) {
	if ( 0 !== strpos( get_locale(), 'en' ) ) {
		// সাইটের ভাষা বাংলা করা থাকলেও এই পেজে WordPress আর WooCommerce-এর লেখা English
		add_filter( 'locale', function () {
			return 'en_US';
		} );
		unload_textdomain( 'default' );
		$GLOBALS['wp_locale'] = new WP_Locale(); // phpcs:ignore
	}
	// শুধু এই ক্রেতার যাতায়াতের লিংক। get_permalink-এ হাত দিই না, তাই SEO প্লাগইনে বাংলা ঠিকানাই জমা থাকে।
	foreach ( [ 'wp_redirect', 'woocommerce_get_cart_url', 'woocommerce_get_checkout_url', 'woocommerce_ajax_get_endpoint', 'woocommerce_get_return_url', 'woocommerce_get_checkout_order_received_url', 'woocommerce_get_checkout_payment_url' ] as $nr_hook ) {
		add_filter( $nr_hook, 'nr_en_url', 99 );
	}
	if ( ! wp_doing_ajax() ) {
		// WooCommerce ব্যাগ আর চেকআউটের হিসাব এই hook-এই পাঠায় (priority 0), তাই তার আগে শুরু
		add_action( 'template_redirect', function () {
			if ( is_feed() || is_robots() || is_favicon() ) {
				return;
			}
			$ajax = isset( $_GET['wc-ajax'] ); // phpcs:ignore
			$mine = ! $ajax && current_user_can( 'edit_theme_options' );
			nr_learn_shop();
			ob_start( function ( $page ) use ( $ajax, $mine ) {
				$first = ltrim( $page )[0] ?? '';
				if ( '{' === $first || '[' === $first ) {
					return nr_english_json( $page );
				}
				$left = [];
				$page = nr_english_html( $page, $left );
				if ( $mine && $left && ! is_404() ) {
					nr_note_left( array_keys( $left ) );
				}
				return $ajax ? $page : nr_english_head( $page );
			} );
		}, -10 );
	}
}
/** দোকানদার নিজে লগইন করে English পেজ দেখলে যা বাংলায় থেকে গেছে তা টুকে রাখা, সেটআপ পেজে দেখায়। */
function nr_note_left( $texts ) {
	$old = (array) get_option( 'nooriyah_english_left', [] );
	$new = array_filter( $texts, function ( $t ) {
		return 'বাংলা' !== $t && mb_strlen( $t ) <= 400;
	} );
	$all = array_slice( array_values( array_unique( array_merge( $old, $new ) ) ), 0, 150 );
	if ( $all !== $old ) {
		update_option( 'nooriyah_english_left', $all, false );
	}
}
