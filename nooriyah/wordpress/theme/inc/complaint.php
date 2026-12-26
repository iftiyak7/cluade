<?php
/**
 * অভিযোগ।
 * ক্রেতা কী হয়েছে লিখে (চাইলে ছবিসহ) পাঠান, সেটা admin-এর "অভিযোগ" মেনুতে জমা হয় আর দোকানের ই-মেইলে খবর যায়।
 * অর্ডারের লিংক থেকে এলে নাম আর নম্বর আবার লিখতে হয় না।
 */
defined( 'ABSPATH' ) || exit;

const NR_SHOTS = 3; // সর্বোচ্চ কয়টা ছবি

function nr_troubles() {
	return [ 'broken' => 'ভাঙা, ফাটা বা লিক', 'wrong' => 'ভুল পণ্য এসেছে', 'less' => 'কম এসেছে', 'quality' => 'মান ঠিক লাগছে না', 'late' => 'আসতে দেরি হচ্ছে', 'money' => 'টাকা বা ফেরত', 'other' => 'অন্য কিছু' ];
}
function nr_states() {
	return [ 'new' => 'নতুন', 'look' => 'দেখছি', 'done' => 'মিটেছে' ];
}
function nr_state( $c ) {
	$s = (string) get_post_meta( $c->ID, '_nr_state', true );
	return isset( nr_states()[ $s ] ) ? $s : 'new';
}

add_action( 'init', function () {
	register_post_type( 'nr_complaint', [
		'labels'              => [ 'name' => 'অভিযোগ', 'singular_name' => 'অভিযোগ', 'menu_name' => 'অভিযোগ', 'all_items' => 'সব অভিযোগ', 'edit_item' => 'অভিযোগ', 'search_items' => 'খুঁজুন', 'not_found' => 'কোনো অভিযোগ নেই।', 'not_found_in_trash' => 'Trash খালি।' ],
		'public'              => false,
		'show_ui'             => true,
		'show_in_rest'        => false,
		'exclude_from_search' => true,
		'menu_position'       => 56,
		'menu_icon'           => 'dashicons-megaphone',
		'supports'            => false,
		'rewrite'             => false,
		'query_var'           => false,
		// যারা অর্ডার দেখতে পারেন তারাই। হাতে নতুন বানানো যায় না।
		'capability_type'     => 'shop_order',
		'map_meta_cap'        => true,
		'capabilities'        => [ 'create_posts' => 'do_not_allow' ],
	] );
} );

/* ── ক্রেতার দিক ── */
function nr_complaint_key( $c ) {
	return substr( hash_hmac( 'sha256', 'complaint|' . $c->ID . '|' . $c->post_date_gmt, wp_salt( 'auth' ) ), 0, 16 );
}
function nr_complaint_url( $c ) {
	return add_query_arg( [ 'no' => $c->ID, 'k' => nr_complaint_key( $c ) ], get_permalink( nr_page( 'complaint' ) ) );
}
function nr_linked_complaint() {
	// phpcs:disable WordPress.Security
	$c   = isset( $_GET['no'] ) && is_string( $_GET['no'] ) ? get_post( absint( $_GET['no'] ) ) : null;
	$key = is_string( $_GET['k'] ?? null ) ? $_GET['k'] : '';
	// phpcs:enable
	return $c && 'nr_complaint' === $c->post_type && 'publish' === $c->post_status && hash_equals( nr_complaint_key( $c ), $key ) ? $c : null;
}
function nr_order_complaints( $order ) {
	return get_posts( [ 'post_type' => 'nr_complaint', 'post_status' => 'publish', 'numberposts' => 5, 'meta_key' => '_nr_order', 'meta_value' => $order->get_id() ] ); // phpcs:ignore
}
/** অভিযোগ এখন কোন অবস্থায়, আর দোকানের উত্তর। */
function nr_complaints_html( $list ) {
	$html = '';
	foreach ( $list as $c ) {
		$no    = nr_digits( $c->ID );
		$state = nr_state( $c );
		$word  = [ 'new' => nr_t( 'পেয়েছি', 'Received' ), 'look' => nr_t( 'দেখছি', 'Looking into it' ), 'done' => nr_t( 'মিটেছে', 'Settled' ) ][ $state ];
		$pics  = count( array_filter( (array) get_post_meta( $c->ID, '_nr_pics', true ) ) );
		$n     = nr_digits( $pics );
		$say   = trim( (string) get_post_meta( $c->ID, '_nr_reply', true ) );
		$html .= "<div class=\"heard heard-$state\"><p><b>" . nr_t( "অভিযোগ $no", "Complaint $no" ) . "</b><span>$word</span></p>" . ( $pics ? '<p>' . nr_t( "ছবি পেয়েছি {$n}টা", "Photos received: $n" ) . '</p>' : '' ) . ( $say ? '<p>' . nl2br( esc_html( $say ) ) . '</p>' : '' ) . '</div>';
	}
	return $html;
}

add_action( 'template_redirect', function () {
	if ( 'POST' !== ( $_SERVER['REQUEST_METHOD'] ?? '' ) || ! nr_page( 'complaint' ) || ! is_page( nr_page( 'complaint' ) ) ) {
		return;
	}
	if ( isset( $_POST['nr_tell'] ) ) { // phpcs:ignore
		nr_complaint_take();
	} elseif ( ! $_POST && (int) ( $_SERVER['CONTENT_LENGTH'] ?? 0 ) > 0 ) { // phpcs:ignore
		// ছবি এত বড় যে server পুরো ফর্মটাই ফেলে দিয়েছে
		nr_help( [ 'wrong' => [ 'all' => nr_t( 'ছবিগুলো বেশি বড়। ছবি ছাড়া পাঠান, ছবি WhatsApp-এ দিন।', 'The photos are too large. Send it without them and share the photos on WhatsApp.' ) ], 'was' => [] ] );
	}
}, 6 );
function nr_complaint_take() {
	$order = nr_linked_order();
	$x     = [ 'name' => nr_posted( 'nr_name' ), 'phone' => nr_posted( 'nr_phone' ), 'no' => nr_posted( 'nr_no' ), 'what' => nr_posted( 'nr_what' ), 'text' => mb_substr( nr_posted( 'nr_text', true ), 0, 3000 ) ];
	$phone = $order ? $order->get_billing_phone() : nr_phone( $x['phone'] );
	$name  = $order ? trim( $order->get_formatted_billing_full_name() ) : mb_substr( $x['name'], 0, 80 );
	$ip    = WC_Geolocation::get_ip_address();
	$wrong = [];
	if ( '' === $name ) {
		$wrong['name'] = nr_t( 'আপনার নাম লিখুন।', 'Please write your name.' );
	}
	if ( ! $phone ) {
		$wrong['phone'] = nr_t( '১১ সংখ্যার সঠিক মোবাইল নম্বর লিখুন।', 'Please write a correct 11-digit mobile number.' );
	}
	if ( ! isset( nr_troubles()[ $x['what'] ] ) ) {
		$wrong['what'] = nr_t( 'কী হয়েছে, একটা বেছে নিন।', 'Please pick what happened.' );
	}
	if ( mb_strlen( $x['text'] ) < 3 ) {
		$wrong['text'] = nr_t( 'কী হয়েছে একটু লিখুন।', 'Please write a little about it.' );
	}
	// nr_site ঘরটা মানুষ দেখেন না, শুধু ফর্ম ভরার রোবট লেখে
	if ( ! $wrong && ( '' !== nr_posted( 'nr_site' ) || nr_too_many( 'tell', $ip, 20, HOUR_IN_SECONDS ) ) ) {
		$wrong['all'] = nr_t( 'এখন নেওয়া গেল না। ফোন বা WhatsApp-এ জানান, সাথে সাথেই দেখব।', 'We could not take this now. Please call or message us on WhatsApp.' );
	}
	if ( $wrong ) {
		nr_help( [ 'wrong' => $wrong, 'was' => $x ] );
		return;
	}
	// একই লেখা দুইবার চাপলেও একটাই অভিযোগ
	$twin = 'nr_twin_' . md5( "$phone|{$x['what']}|{$x['text']}" );
	$old  = get_post( (int) get_transient( $twin ) ?: -1 );
	if ( $old && 'nr_complaint' === $old->post_type ) {
		wp_safe_redirect( nr_complaint_url( $old ) );
		exit;
	}
	nr_too_many( 'tell', $ip, 20, HOUR_IN_SECONDS, true );
	if ( ! $order && $x['no'] ) {
		$found = nr_find_order( $x['no'] );
		$order = $found && nr_phone( $found->get_billing_phone() ) === $phone ? $found : null;
	}
	$id = wp_insert_post( [ 'post_type' => 'nr_complaint', 'post_status' => 'publish', 'post_title' => wp_slash( nr_troubles()[ $x['what'] ] . ', ' . $name ), 'post_content' => wp_slash( $x['text'] ), 'comment_status' => 'closed', 'ping_status' => 'closed' ] );
	if ( ! $id || is_wp_error( $id ) ) {
		nr_help( [ 'wrong' => [ 'all' => nr_t( 'জমা হলো না, আবার চেষ্টা করুন।', 'It was not saved. Please try again.' ) ], 'was' => $x ] );
		return;
	}
	set_transient( $twin, $id, 15 * MINUTE_IN_SECONDS );
	foreach ( [ 'state' => 'new', 'name' => $name, 'phone' => $phone, 'no' => $order ? ltrim( (string) $order->get_order_number(), '#' ) : mb_substr( $x['no'], 0, 40 ), 'order' => $order ? $order->get_id() : '', 'what' => $x['what'] ] as $k => $v ) {
		if ( '' !== $v ) {
			add_post_meta( $id, "_nr_$k", wp_slash( $v ), true );
		}
	}
	nr_complaint_shots( $id );
	if ( $order ) {
		$order->add_order_note( 'ক্রেতা অভিযোগ জানিয়েছেন (' . nr_ascii( (string) $id ) . '): ' . nr_troubles()[ $x['what'] ] . '। ' . $x['text'] );
	}
	nr_complaint_mail( get_post( $id ) );
	wp_safe_redirect( nr_complaint_url( get_post( $id ) ) );
	exit;
}
/** ছবি জমা রাখা। প্রতিটা নতুন করে আঁকা হয়, তাতে ফাইলের ভেতরে লুকানো কিছু বা ছবি তোলার জায়গার তথ্য থাকে না। */
function nr_complaint_shots( $id ) {
	$got = $_FILES['nr_pics'] ?? null; // phpcs:ignore
	if ( ! $got || ! is_array( $got['tmp_name'] ) ) {
		return;
	}
	require_once ABSPATH . 'wp-admin/includes/file.php';
	require_once ABSPATH . 'wp-admin/includes/image.php';
	$small = function () {
		return [ 'thumbnail' => [ 'width' => 150, 'height' => 150, 'crop' => true ] ];
	};
	add_filter( 'intermediate_image_sizes_advanced', $small, 999 );
	$kept = [];
	foreach ( array_slice( array_keys( $got['tmp_name'] ), 0, NR_SHOTS ) as $i ) {
		$file = [ 'name' => (string) $got['name'][ $i ], 'type' => (string) $got['type'][ $i ], 'tmp_name' => $got['tmp_name'][ $i ], 'error' => $got['error'][ $i ], 'size' => $got['size'][ $i ] ];
		$end  = strtolower( pathinfo( $file['name'], PATHINFO_EXTENSION ) );
		if ( UPLOAD_ERR_OK !== $file['error'] || $file['size'] > 12 * MB_IN_BYTES || ! in_array( $end, [ 'jpg', 'jpeg', 'png', 'webp' ], true ) ) {
			continue;
		}
		$file['name'] = "ovijog-$id-" . strtolower( wp_generate_password( 14, false ) ) . ".$end";
		$up           = wp_handle_upload( $file, [ 'test_form' => false, 'mimes' => [ 'jpg|jpeg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp' ] ] );
		if ( ! empty( $up['error'] ) ) {
			continue;
		}
		$pic  = wp_get_image_editor( $up['file'] );
		$done = is_wp_error( $pic ) ? $pic : null;
		if ( ! $done ) {
			$pic->maybe_exif_rotate();
			$pic->resize( 1600, 1600 );
			$done = $pic->save( $up['file'], $up['type'] );
		}
		if ( is_wp_error( $done ) ) {
			wp_delete_file( $up['file'] );
			continue;
		}
		$a = wp_insert_attachment( [ 'post_mime_type' => $up['type'], 'post_title' => 'অভিযোগ ' . nr_digits( $id ), 'post_status' => 'inherit' ], $done['path'], $id );
		if ( $a && ! is_wp_error( $a ) ) {
			wp_update_attachment_metadata( $a, wp_generate_attachment_metadata( $a, $done['path'] ) );
			$kept[] = $a;
		}
	}
	remove_filter( 'intermediate_image_sizes_advanced', $small, 999 );
	if ( $kept ) {
		add_post_meta( $id, '_nr_pics', $kept, true );
	}
}
/** খবরটা যায় যেখানে নতুন অর্ডারের ই-মেইল যায়। */
function nr_complaint_mail( $c ) {
	$new  = WC()->mailer()->get_emails()['WC_Email_New_Order'] ?? null;
	$to   = $new ? $new->get_recipient() : '';
	$meta = function ( $k ) use ( $c ) {
		return (string) get_post_meta( $c->ID, "_nr_$k", true );
	};
	wp_mail( $to ?: get_option( 'admin_email' ), 'নতুন অভিযোগ ' . $c->ID . ': ' . nr_troubles()[ $meta( 'what' ) ], implode( "\n", array_filter( [ $meta( 'name' ) . ', ' . $meta( 'phone' ), $meta( 'no' ) ? 'অর্ডার: ' . $meta( 'no' ) : '', '', $c->post_content, '', 'দেখুন: ' . admin_url( "post.php?post={$c->ID}&action=edit" ) ], 'is_string' ) ) );
}

// অভিযোগ একেবারে মুছলে তার ছবিও মোছে
add_action( 'before_delete_post', function ( $id, $post ) {
	if ( 'nr_complaint' === $post->post_type ) {
		foreach ( array_filter( (array) get_post_meta( $id, '_nr_pics', true ) ) as $a ) {
			wp_delete_attachment( $a, true );
		}
	}
}, 10, 2 );

/* ── দোকানদারের জন্য ── */
if ( ! is_admin() ) {
	return;
}
add_action( 'admin_menu', function () {
	global $menu;
	$n = current_user_can( 'edit_shop_orders' ) ? count( get_posts( [ 'post_type' => 'nr_complaint', 'post_status' => 'publish', 'numberposts' => 99, 'fields' => 'ids', 'meta_key' => '_nr_state', 'meta_value' => 'new' ] ) ) : 0; // phpcs:ignore
	foreach ( $n ? $menu : [] as $i => $m ) {
		if ( 'edit.php?post_type=nr_complaint' === $m[2] ) {
			$menu[ $i ][0] .= ' <span class="awaiting-mod"><span>' . $n . '</span></span>'; // phpcs:ignore
		}
	}
}, 99 );
add_filter( 'manage_nr_complaint_posts_columns', function ( $c ) {
	return [ 'cb' => $c['cb'] ?? '', 'title' => 'কী হয়েছে', 'nr_phone' => 'মোবাইল', 'nr_order' => 'অর্ডার', 'nr_state' => 'অবস্থা', 'date' => $c['date'] ?? 'তারিখ' ];
} );
add_action( 'manage_nr_complaint_posts_custom_column', function ( $col, $id ) {
	if ( 'nr_phone' === $col ) {
		echo esc_html( get_post_meta( $id, '_nr_phone', true ) );
	} elseif ( 'nr_order' === $col ) {
		echo nr_complaint_order_link( $id ); // phpcs:ignore
	} elseif ( 'nr_state' === $col ) {
		$s = nr_state( get_post( $id ) );
		echo '<b style="color:' . esc_attr( [ 'new' => '#b32d2e', 'look' => '#b45309', 'done' => '#09784e' ][ $s ] ) . '">' . esc_html( nr_states()[ $s ] ) . '</b>';
	}
}, 10, 2 );
function nr_complaint_order_link( $id ) {
	$order = wc_get_order( (int) get_post_meta( $id, '_nr_order', true ) );
	$no    = esc_html( get_post_meta( $id, '_nr_no', true ) );
	return $order ? '<a href="' . esc_url( $order->get_edit_order_url() ) . '">' . $no . '</a>' : ( $no ? "$no (মেলেনি)" : '-' );
}
add_filter( 'post_row_actions', function ( $a, $post ) {
	return 'nr_complaint' === $post->post_type ? array_intersect_key( $a, [ 'edit' => 1, 'trash' => 1, 'untrash' => 1, 'delete' => 1 ] ) : $a;
}, 20, 2 );
add_filter( 'bulk_actions-edit-nr_complaint', function ( $a ) {
	unset( $a['edit'] );
	return $a;
} );
add_action( 'add_meta_boxes_nr_complaint', function () {
	remove_meta_box( 'submitdiv', 'nr_complaint', 'side' );
	remove_meta_box( 'slugdiv', 'nr_complaint', 'normal' );
	add_meta_box( 'nr_said', 'ক্রেতা যা জানিয়েছেন', 'nr_complaint_box', 'nr_complaint', 'normal', 'high' );
	add_meta_box( 'nr_answer', 'কী করলেন', 'nr_complaint_side', 'nr_complaint', 'side', 'high' );
} );
function nr_complaint_box( $c ) {
	$meta  = function ( $k ) use ( $c ) {
		return (string) get_post_meta( $c->ID, "_nr_$k", true );
	};
	$phone = $meta( 'phone' );
	$rows  = [
		'কী হয়েছে' => '<b>' . esc_html( nr_troubles()[ $meta( 'what' ) ] ?? '' ) . '</b>',
		'বিস্তারিত'  => nl2br( esc_html( $c->post_content ) ),
		'নাম'       => esc_html( $meta( 'name' ) ),
		'মোবাইল'    => '<a href="' . esc_url( "tel:$phone" ) . '">' . esc_html( $phone ) . '</a>',
		'অর্ডার'    => nr_complaint_order_link( $c->ID ),
		'কখন'       => esc_html( nr_digits( get_the_date( 'd/m/Y, g:i A', $c ) ) ),
	];
	$pics = '';
	foreach ( (array) get_post_meta( $c->ID, '_nr_pics', true ) as $a ) {
		$pics .= $a ? '<a href="' . esc_url( (string) wp_get_attachment_url( $a ) ) . '" target="_blank" rel="noopener" style="display:inline-block;margin:0 8px 8px 0">' . wp_get_attachment_image( $a, 'thumbnail' ) . '</a>' : '';
	}
	if ( $pics ) {
		$rows['ছবি'] = $pics;
	}
	echo '<table class="widefat striped" style="border:0"><tbody>';
	foreach ( $rows as $k => $v ) {
		echo '<tr><td style="width:110px"><b>' . esc_html( $k ) . '</b></td><td style="font-size:14px">' . $v . '</td></tr>'; // phpcs:ignore
	}
	echo '</tbody></table>';
}
function nr_complaint_side( $c ) {
	wp_nonce_field( 'nr_answer', 'nr_answer_ok' );
	$now   = nr_state( $c );
	$reply = (string) get_post_meta( $c->ID, '_nr_reply', true );
	echo '<p><label for="nr_state"><b>অবস্থা</b></label><br><select id="nr_state" name="nr_state" style="width:100%">';
	foreach ( nr_states() as $k => $name ) {
		echo '<option value="' . esc_attr( $k ) . '"' . selected( $k, $now, false ) . '>' . esc_html( $name ) . '</option>';
	}
	echo '</select></p><p><label for="nr_reply"><b>ক্রেতাকে উত্তর</b></label><br><textarea id="nr_reply" name="nr_reply" rows="5" style="width:100%">' . esc_textarea( $reply ) . '</textarea></p><p class="description">সেভ করলে ক্রেতা তার লিংকে অবস্থা আর উত্তর দেখেন।</p><p><button class="button button-primary" name="save" value="1">সেভ করুন</button></p>';
	$phone = nr_phone( get_post_meta( $c->ID, '_nr_phone', true ) );
	if ( $phone && nr_page( 'complaint' ) ) {
		$text = 'আসসালামু আলাইকুম, NOORIYAH থেকে বলছি, আপনার অভিযোগ ' . nr_digits( $c->ID ) . ' নিয়ে। ' . ( $reply ? $reply : 'আমরা দেখছি।' ) . "\n" . nr_complaint_url( $c );
		echo '<p><a class="button" target="_blank" rel="noopener" href="' . esc_attr( "https://wa.me/88$phone?text=" . rawurlencode( $text ) ) . '">ক্রেতাকে WhatsApp-এ জানান</a></p>';
	}
	echo '<p><a class="submitdelete" style="color:#b32d2e" href="' . esc_url( (string) get_delete_post_link( $c->ID ) ) . '">Trash-এ ফেলুন</a></p>';
}
add_action( 'save_post_nr_complaint', function ( $id ) {
	if ( ! isset( $_POST['nr_answer_ok'], $_POST['nr_state'] ) || ! wp_verify_nonce( sanitize_text_field( wp_unslash( $_POST['nr_answer_ok'] ) ), 'nr_answer' ) || ! current_user_can( 'edit_post', $id ) ) {
		return;
	}
	$s = nr_posted( 'nr_state' );
	if ( isset( nr_states()[ $s ] ) ) {
		update_post_meta( $id, '_nr_state', $s );
	}
	update_post_meta( $id, '_nr_reply', wp_slash( nr_posted( 'nr_reply', true ) ) );
} );
