<?php
/**
 * bKash, হাতে মিলিয়ে দেখা: ক্রেতা নিজের অ্যাপ থেকে টাকা পাঠিয়ে TrxID লেখেন, দোকানদার মিলিয়ে দেখে অর্ডার এগিয়ে দেন।
 * bKash-এর সাথে কোনো স্বয়ংক্রিয় যোগাযোগ নেই, তাই টাকা সত্যিই এসেছে কি না সেটা দোকানদারকেই দেখতে হয়।
 */
defined( 'ABSPATH' ) || exit;

add_filter( 'woocommerce_payment_gateways', function ( $all ) {
	$all[] = 'NR_Bkash';
	return $all;
} );

/**
 * হাতে পেয়ে টাকা সবসময় আগে। WooCommerce নতুন পেমেন্টকে তালিকার প্রথমে বসায়, আর প্রথমটাই আগে থেকে বাছা থাকে।
 * bKash আগে বাছা থাকলে যিনি হাতে পেয়ে দিতে চান তাঁর অর্ডার আটকে যেত।
 */
add_filter( 'woocommerce_available_payment_gateways', function ( $all ) {
	if ( isset( $all['cod'], $all['nooriyah_bkash'] ) ) {
		$bkash = $all['nooriyah_bkash'];
		unset( $all['nooriyah_bkash'] );
		$at  = array_search( 'cod', array_keys( $all ), true ) + 1;
		$all = array_slice( $all, 0, $at, true ) + [ 'nooriyah_bkash' => $bkash ] + array_slice( $all, $at, null, true );
	}
	return $all;
}, 20 );

/** বাংলা সংখ্যা, ফাঁকা, +88 সব বাদ দিয়ে ১১ সংখ্যার মোবাইল। ঠিক না হলে ''। */
function nr_mobile( $v ) {
	$v = preg_replace( '/^(?:00)?88(?=01)/', '', preg_replace( '/\D/', '', nr_ascii( (string) $v ) ) );
	return preg_match( '/^01[3-9]\d{8}$/', $v ) ? $v : '';
}

class NR_Bkash extends WC_Payment_Gateway {
	public $number = '';
	public $kind   = '';
	public $extra  = '';

	public function __construct() {
		$this->id                 = 'nooriyah_bkash';
		$this->has_fields         = true;
		$this->method_title       = 'bKash (নিজে মিলিয়ে দেখা)';
		$this->method_description = 'ক্রেতা আপনার bKash নম্বরে টাকা পাঠিয়ে TrxID লিখে অর্ডার দেন। অর্ডার "On hold" হয়ে আসে। bKash অ্যাপে টাকা আর TrxID মিলিয়ে দেখে status "Processing" করুন।';
		$this->init_form_fields();
		$this->init_settings();
		$this->title  = $this->get_option( 'title' );
		$this->number = nr_mobile( $this->get_option( 'number' ) );
		$this->kind   = 'payment' === $this->get_option( 'kind' ) ? 'Payment' : 'Send Money';
		$this->extra  = $this->get_option( 'extra' );
		add_action( "woocommerce_update_options_payment_gateways_{$this->id}", [ $this, 'process_admin_options' ] );
	}

	public function init_form_fields() {
		$this->form_fields = [
			'enabled' => [ 'title' => 'চালু', 'type' => 'checkbox', 'label' => 'চেকআউটে bKash দেখাবে', 'default' => 'yes' ],
			'number'  => [ 'title' => 'আপনার bKash নম্বর', 'type' => 'text', 'placeholder' => '01XXXXXXXXX', 'description' => 'এই নম্বরে ক্রেতা টাকা পাঠাবেন, তাই ভালো করে মিলিয়ে নিন। খালি থাকলে চেকআউটে bKash দেখায় না।', 'default' => '' ],
			'kind'    => [ 'title' => 'নম্বরটা কোন ধরনের', 'type' => 'select', 'options' => [ 'send' => 'Personal (ক্রেতা "Send Money" করবেন)', 'payment' => 'Merchant (ক্রেতা "Payment" করবেন)' ], 'default' => 'send' ],
			'title'   => [ 'title' => 'চেকআউটে নাম', 'type' => 'text', 'default' => 'bKash' ],
			'extra'   => [ 'title' => 'বাড়তি কথা', 'type' => 'textarea', 'description' => 'চাইলে এক লাইন, যেমন কতক্ষণে নিশ্চিত করেন। খালি রাখলে কিছু দেখায় না।', 'default' => '' ],
		];
	}
	public function validate_number_field( $key, $value ) { // phpcs:ignore
		$n = nr_mobile( $value );
		if ( ! $n && '' !== trim( (string) $value ) ) {
			WC_Admin_Settings::add_error( 'bKash নম্বর ঠিক নেই। 01 দিয়ে শুরু ১১ সংখ্যার নম্বর লিখুন।' );
			return $this->get_option( 'number' );
		}
		return $n;
	}
	public function needs_setup() {
		return ! $this->number;
	}
	public function is_available() {
		return $this->number && parent::is_available();
	}

	/** চেকআউটের ঘর। */
	public function payment_fields() {
		$order = is_wc_endpoint_url( 'order-pay' ) ? wc_get_order( absint( get_query_var( 'order-pay' ) ) ) : null;
		$total = nr_taka( $order ? $order->get_total() : ( WC()->cart ? WC()->cart->get_total( 'edit' ) : 0 ) );
		$show  = substr( $this->number, 0, 5 ) . '-' . substr( $this->number, 5 );
		$copy  = '<span class="bk-no"><b>' . esc_html( $show ) . '</b><button type="button" data-copy="' . esc_attr( $this->number ) . '" data-done="' . esc_attr( nr_t( 'কপি হয়েছে', 'Copied' ) ) . '">' . nr_t( 'কপি করুন', 'Copy' ) . '</button></span>';
		$kind  = "<b>$this->kind</b>";
		$steps = nr_t(
			[ "bKash অ্যাপ খুলে $kind বেছে নিন।", "এই নম্বরে পাঠান: $copy", "মোট <b class=\"bk-sum\">$total</b> পাঠান।", 'টাকা পাঠানোর পর যে TrxID পাবেন সেটা নিচে লিখুন।' ],
			[ "Open the bKash app and choose $kind.", "Send to this number: $copy", "Send <b class=\"bk-sum\">$total</b> in total.", 'Write the TrxID you get after sending the money below.' ]
		);
		echo '<div class="bk"><ol class="bk-steps"><li>' . implode( '</li><li>', $steps ) . '</li></ol>'; // phpcs:ignore
		if ( $this->extra ) {
			echo '<p>' . esc_html( $this->extra ) . '</p>';
		}
		$star = '&nbsp;<span class="required" aria-hidden="true">*</span>';
		echo '<p class="form-row validate-required" id="nr_bkash_from_field"><label for="nr_bkash_from">' . esc_html( nr_t( 'যে bKash নম্বর থেকে পাঠালেন', 'The bKash number you sent from' ) ) . $star . '</label><input type="tel" class="input-text" id="nr_bkash_from" name="nr_bkash_from" inputmode="tel" autocomplete="tel" placeholder="01XXXXXXXXX" aria-required="true"></p>' // phpcs:ignore
			. '<p class="form-row validate-required" id="nr_bkash_trx_field"><label for="nr_bkash_trx">TrxID' . $star . '</label><input type="text" class="input-text" id="nr_bkash_trx" name="nr_bkash_trx" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="20" placeholder="' . esc_attr( nr_t( 'যেমন 8N7A6D5C4B', 'e.g. 8N7A6D5C4B' ) ) . '" aria-required="true"></p></div>'; // phpcs:ignore
	}
	private function posted() {
		// phpcs:disable WordPress.Security.NonceVerification
		$raw = function ( $k ) {
			return sanitize_text_field( wp_unslash( $_POST[ $k ] ?? '' ) );
		};
		// phpcs:enable
		return [ $raw( 'nr_bkash_from' ), nr_mobile( $raw( 'nr_bkash_from' ) ), strtoupper( preg_replace( '/[\s-]+/u', '', nr_ascii( $raw( 'nr_bkash_trx' ) ) ) ) ];
	}
	public function validate_fields() {
		list( $typed, $from, $trx ) = $this->posted();
		$bad = [];
		if ( ! $from ) {
			$bad['nr_bkash_from'] = '' === $typed ? nr_t( 'যে bKash নম্বর থেকে টাকা পাঠালেন সেটা লিখুন।', 'Write the bKash number you sent the money from.' ) : nr_t( 'bKash নম্বরটা ঠিক নেই, আবার দেখুন।', 'That bKash number does not look right. Please check it.' );
		}
		if ( '' === $trx ) {
			$bad['nr_bkash_trx'] = nr_t( 'bKash-এর TrxID লিখুন।', 'Write the bKash TrxID.' );
		} elseif ( ! preg_match( '/^[A-Z0-9]{8,12}$/', $trx ) ) {
			$bad['nr_bkash_trx'] = nr_t( 'TrxID ঠিক নেই। bKash-এ যেমন দেখাচ্ছে হুবহু তেমন লিখুন।', 'That TrxID does not look right. Write it exactly as bKash shows it.' );
		} elseif ( $this->used( $trx ) ) {
			$bad['nr_bkash_trx'] = nr_t( 'এই TrxID দিয়ে আগেই একটা অর্ডার হয়েছে। ঠিক লিখেছেন কি না দেখুন, না মিললে আমাদের ফোন করুন।', 'An order already uses this TrxID. Please check it, or call us if it is correct.' );
		}
		foreach ( $bad as $id => $text ) {
			wc_add_notice( $text, 'error', [ 'id' => $id ] );
		}
		return ! $bad;
	}
	/** একই TrxID দিয়ে দুইবার অর্ডার নয়। বাতিল বা না হওয়া অর্ডার, আর এই অর্ডারটাই আবার দিলে গোনা হয় না। */
	private function used( $trx ) {
		$mine = absint( get_query_var( 'order-pay' ) ) ?: ( WC()->session ? absint( WC()->session->get( 'order_awaiting_payment' ) ) : 0 );
		foreach ( wc_get_orders( [ 'transaction_id' => $trx, 'limit' => 5, 'return' => 'ids', 'status' => array_diff( array_keys( wc_get_order_statuses() ), [ 'wc-cancelled', 'wc-failed' ] ) ] ) as $id ) {
			if ( (int) $id !== $mine ) {
				return true;
			}
		}
		return false;
	}
	public function process_payment( $order_id ) {
		$order = wc_get_order( $order_id );
		list( , $from, $trx ) = $this->posted();
		$order->set_transaction_id( $trx );
		$order->update_meta_data( '_nr_bkash_from', $from );
		$order->update_meta_data( '_nr_bkash_to', $this->number );
		// on-hold হলে WooCommerce নিজেই স্টক কমায় আর নতুন অর্ডারের খবর পাঠায়
		$order->update_status( 'on-hold', "bKash: $from থেকে $this->number নম্বরে, TrxID $trx, মোট ৳" . $order->get_total() . '। অ্যাপে মিলিয়ে দেখে status Processing করুন।' );
		if ( WC()->cart ) {
			WC()->cart->empty_cart();
		}
		return [ 'result' => 'success', 'redirect' => $this->get_return_url( $order ) ];
	}
}

/* ── দোকানদার যা দেখেন ── */
function nr_bkash_order( $order ) {
	return $order instanceof WC_Order && 'nooriyah_bkash' === $order->get_payment_method() && $order->get_transaction_id();
}
add_action( 'woocommerce_admin_order_data_after_billing_address', function ( $order ) {
	if ( nr_bkash_order( $order ) ) {
		echo '<div class="nr-bkash" style="margin-top:12px;padding:10px 12px;border:1px solid #c3c4c7;background:#f6f7f7"><p style="margin:0"><b>bKash পেমেন্ট</b><br>TrxID: <code>' . esc_html( $order->get_transaction_id() ) . '</code><br>যে নম্বর থেকে: ' . esc_html( $order->get_meta( '_nr_bkash_from' ) ) . '<br>যে নম্বরে: ' . esc_html( $order->get_meta( '_nr_bkash_to' ) ) . '<br>মোট: ' . wp_kses_post( $order->get_formatted_order_total() )
			. ( $order->has_status( 'on-hold' ) ? '<br><b style="color:#b45309">bKash অ্যাপে মিলিয়ে দেখে status "Processing" করুন।</b>' : '' ) . '</p></div>';
	}
} );
add_filter( 'woocommerce_email_order_meta_fields', function ( $fields, $admin, $order ) {
	if ( nr_bkash_order( $order ) ) {
		$fields['nr_bkash'] = [ 'label' => 'bKash', 'value' => 'TrxID ' . $order->get_transaction_id() . ( $admin ? ', ' . $order->get_meta( '_nr_bkash_from' ) . ' থেকে। অ্যাপে মিলিয়ে দেখুন।' : '' ) ];
	}
	return $fields;
}, 20, 3 );
