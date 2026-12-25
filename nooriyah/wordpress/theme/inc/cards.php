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
