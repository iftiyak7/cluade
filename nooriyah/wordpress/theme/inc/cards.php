<?php
defined( 'ABSPATH' ) || exit;

function nr_price( $s, $mark = false ) {
	$small = '' === $s['label'] && ! $mark ? '' : '<small>' . esc_html( $s['label'] ) . ( $mark ? '<span class="mark">' . nr_icon( 'lab' ) . 'পরীক্ষিত</span>' : '' ) . '</small>';
	if ( null === $s['price'] ) {
		return "<span class=\"price\">$small<b class=\"ask\">দাম জেনে নিন</b></span>";
	}
	return "<span class=\"price\">$small<b>" . nr_taka( $s['price'] ) . '</b>' . ( $s['was'] ? ' <s>' . nr_taka( $s['was'] ) . '</s>' : '' ) . '</span>';
}

function nr_pic_html( $size, $alt = '', $attrs = 'loading="lazy"' ) {
	list( $src, $w, $h ) = nr_pic( $size );
	return '<img src="' . esc_url( $src ) . "\" alt=\"" . esc_attr( $alt ) . "\" width=\"$w\" height=\"$h\"" . ( $attrs ? " $attrs" : '' ) . '>';
}

function nr_add_button( $item, $s ) {
	if ( $item['gone'] ) {
		return '<a class="btn btn-line add-gone" href="' . esc_url( $s['url'] ) . '">এলে জানান</a>';
	}
	if ( ! $s['in'] || ! nr_own_form( $item ) ) {
		return '<a class="btn add" href="' . esc_url( $s['url'] ) . '">দেখে নিন</a>';
	}
	$one = 'simple' === $item['type'];
	$go  = isset( $s['pre'] ) ? 'প্রি-অর্ডার' : 'ব্যাগে রাখুন';
	return sprintf(
		'<a class="btn add button add_to_cart_button ajax_add_to_cart product_type_%s" href="%s" data-product_id="%d" data-product_sku="%s" data-quantity="1" rel="nofollow" aria-label="%s"><span class="add-go">%s</span><span class="add-ok">%sরাখা হয়েছে</span></a>',
		$one ? 'simple' : 'variation',
		esc_url( $one ? '?add-to-cart=' . $s['id'] : $s['url'] ),
		$s['id'],
		esc_attr( $s['sku'] ),
		esc_attr( trim( "{$item['name']}, {$s['label']}", ', ' ) . ( isset( $s['pre'] ) ? ' প্রি-অর্ডার করুন' : ' ব্যাগে রাখুন' ) ),
		$go,
		nr_icon( 'check' )
	);
}

function nr_card( $item, $eager = false ) {
	$s    = $item['sizes'][ $item['pick'] ];
	$pic  = nr_pic( $s );
	$url  = esc_url( $s['url'] );
	$note = '';
	if ( $item['gone'] ) {
		$note = '<span class="badge badge-out">স্টকে নেই</span>';
	} elseif ( isset( $s['pre'] ) ) {
		$note = '<span class="badge badge-brand">প্রি-অর্ডার</span>';
	} elseif ( $s['was'] ) {
		$note = '<span class="badge">' . nr_taka( $s['was'] - $s['price'] ) . ' ছাড়</span>';
	}
	return '<li class="card' . ( $item['gone'] ? ' gone' : '' ) . '"' . ( $item['warm'] ? ' data-warm' : '' ) . '>'
		. '<a class="cpic' . ( $pic[3] ? '' : ' photo' ) . "\" href=\"$url\" tabindex=\"-1\" aria-hidden=\"true\">" . nr_pic_html( $s, '', $eager ? '' : 'loading="lazy"' ) . "$note</a>"
		. "<a class=\"pname\" href=\"$url\">" . esc_html( $item['name'] ) . '</a>'
		. ( $item['gone'] ? '<span class="price"><small>' . esc_html( $s['label'] ) . '</small><span class="gone-t">এখন স্টকে নেই</span></span>' : nr_price( $s, $item['lab'] ) )
		. nr_add_button( $item, $s )
		. '</li>';
}
function nr_cards( $items, $class = 'cards', $eager = 0 ) {
	$n = 0;
	foreach ( $items as $item ) {
		$li[] = nr_card( $item, $n++ < $eager );
	}
	return empty( $li ) ? '' : "<ul class=\"$class\">\n" . implode( "\n", $li ) . "\n</ul>";
}

/** হোমের যে সারি নিজে সরে (assets/app.js-এর rows)। script না চললে আঙুলে সরানো যায়। */
function nr_rail( $items ) {
	return nr_slider( nr_cards( $items, 'cards rail' ), 'পণ্য' );
}
function nr_slider( $list, $what, $ms = '' ) {
	return '<div class="row-box" data-row' . ( $ms ? "=\"$ms\"" : '' ) . ">$list"
		. '<button class="arrow arrow-prev" type="button" data-turn="-1" aria-label="আগের ' . $what . '" hidden>' . nr_icon( 'left' ) . '</button>'
		. '<button class="arrow arrow-next" type="button" data-turn="1" aria-label="পরের ' . $what . '" hidden>' . nr_icon( 'right' ) . '</button>'
		. '<div class="row-bar" hidden><span class="row-track"><i></i></span><button class="hold" type="button" data-hold aria-label="' . $what . ' সরানো থামান"><span class="on-play">' . nr_icon( 'pause' ) . '</span><span class="on-hold">' . nr_icon( 'play' ) . '</span></button></div></div>';
}

/** ক্রেতার লেখা, নিজে সরে। পণ্যের কথা হলে তার ছবি আর লিংক, না হলে নামের প্রথম অক্ষর। */
function nr_says() {
	$li = '';
	for ( $i = 1; $i <= NR_REVIEWS; $i++ ) {
		$text = trim( (string) nr_opt( "review{$i}_text" ) );
		if ( '' === $text ) {
			continue;
		}
		$who  = trim( (string) nr_opt( "review{$i}_who" ) );
		$id   = (int) nr_opt( "review{$i}_product" );
		$item = $id && function_exists( 'nr_item' ) ? nr_item( $id ) : null;
		if ( $item ) {
			$s    = array_values( array_filter( $item['sizes'], function ( $x ) use ( $id ) {
				return in_array( $id, [ (int) $x['page'], (int) $x['id'] ], true );
			} ) )[0] ?? $item['sizes'][0];
			$face = '<a class="say-pic" href="' . esc_url( $s['url'] ) . '" aria-label="' . esc_attr( $item['name'] ) . '">' . nr_pic_html( $s ) . '</a>';
		} else {
			$face = '<span class="say-pic" aria-hidden="true">' . ( preg_match( '/^[A-Za-z]/', $who ) ? esc_html( $who[0] ) : nr_icon( 'bag' ) ) . '</span>';
		}
		$li .= '<li><figure><blockquote' . ( mb_strlen( $text ) < 100 ? ' class="brief"' : '' ) . '>' . esc_html( $text ) . "</blockquote><figcaption>$face<span><strong>" . esc_html( $who ) . '</strong>' . esc_html( nr_opt( "review{$i}_what" ) ) . "</span></figcaption></figure></li>\n";
	}
	if ( $li ) {
		echo '<section class="reviews sec" aria-labelledby="rev-h"><div class="container"><div class="sec-head"><h2 id="rev-h">হাতে পেয়ে যা লিখেছেন</h2>'
			. ( nr_opt( 'facebook' ) ? '<a class="more" href="' . esc_url( nr_opt( 'facebook' ) ) . '">Facebook-এ দেখুন' . nr_icon( 'right' ) . '</a>' : '' ) . '</div>'
			. nr_slider( "<ul class=\"says rail\">$li</ul>", 'রিভিউ', 6500 ) . '</div></section>'; // phpcs:ignore
	}
}

/** হোমের একটা সারি। */
function nr_row( $id, $title, $url, $items ) {
	if ( ! $items ) {
		return;
	}
	echo '<section class="sec row" aria-labelledby="row-' . esc_attr( $id ) . '"><div class="container">'
		. '<div class="sec-head"><h2 id="row-' . esc_attr( $id ) . '">' . esc_html( $title ) . '</h2><a class="more" href="' . esc_url( $url ) . '">সব দেখুন' . nr_icon( 'right' ) . '</a></div>'
		. nr_rail( $items ) . '</div></section>'; // phpcs:ignore
}

/** হোমের স্লাইড: Customizer-এ যা আছে, না বদলালে ডিজাইনেরগুলো। */
function nr_slides() {
	static $out = null;
	if ( null !== $out ) {
		return $out;
	}
	$out  = [];
	$made = nr_known( 'slides' );
	for ( $i = 1; $i <= 6; $i++ ) {
		$get = function ( $k ) use ( $i ) {
			return nr_opt( "slide{$i}_$k" );
		};
		if ( '' === trim( $get( 'heading' ) ) ) {
			continue;
		}
		$old  = $made[ $i - 1 ] ?? null;
		$item = $get( 'product' ) ? nr_item( $get( 'product' ) ) : null;
		$wide = $get( 'wide' ) ? wp_get_attachment_image_src( $get( 'wide' ), 'full' ) : null;
		if ( ! $wide && ! $old ) {
			continue;
		}
		$url = $get( 'link' );
		if ( ! $url && $old && $old['link'] ) {
			$url = 'shop' === $old['link'] ? nr_shop_url() : ( nr_cats()[ $old['link'] ]['url'] ?? '' );
		}
		$url = $url ?: ( $item ? $item['sizes'][ $item['at'] ]['url'] : nr_shop_url() );
		$x   = [ 'h' => $get( 'heading' ), 'p' => $get( 'text' ), 'go' => $get( 'button' ) ?: 'দেখুন', 'url' => $url, 'size' => $item && ! $item['gone'] ? $item['sizes'][ $item['at'] ] : null, 'cut' => nr_known( 'cuts' )[ $old['cut'] ?? 'gur' ] ];
		if ( $wide ) {
			$phone = $get( 'phone' ) ? wp_get_attachment_image_src( $get( 'phone' ), 'large' ) : null;
			$x    += [ 'alt' => get_post_meta( $get( 'wide' ), '_wp_attachment_image_alt', true ), 'src' => $wide[0], 'set' => (string) wp_get_attachment_image_srcset( $get( 'wide' ), 'full' ), 'phone' => $phone ?: ( wp_get_attachment_image_src( $get( 'wide' ), 'large' ) ?: $wide ) ];
		} else {
			$img = NR_URI . "/assets/img/slide-{$old['pic']}";
			$x  += [ 'alt' => $old['alt'], 'src' => "$img-1280.webp", 'set' => "$img-1280.webp 1280w, $img-2000.webp 2000w", 'phone' => [ "$img-p.webp", 840, 580 ] ];
		}
		$out[] = $x;
	}
	return $out;
}
function nr_preload_slide() {
	$s = nr_slides()[0] ?? null;
	if ( ! $s ) {
		return;
	}
	echo '<link rel="preload" as="image" href="' . esc_url( $s['phone'][0] ) . '" media="(max-width: 47.99rem)" fetchpriority="high">' . "\n";
	echo '<link rel="preload" as="image" href="' . esc_url( $s['src'] ) . '" imagesrcset="' . esc_attr( $s['set'] ) . '" imagesizes="(max-width: 90rem) 100vw, 1360px" media="(min-width: 48rem)" fetchpriority="high">' . "\n";
}
