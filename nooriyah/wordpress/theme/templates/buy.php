<?php
/**
 * পণ্যের পেজে সাইজ, পরিমাণ আর "ব্যাগে রাখুন"।
 * WooCommerce-এর নিজের ফর্মের নামগুলোই ব্যবহার করে, তাই Pixel-এর মতো প্লাগইন বোঝে আর script ছাড়াও কেনা যায়।
 */
defined( 'ABSPATH' ) || exit;
global $product;
$item = $args['item'];
$s    = $args['s'];
$many = 'variable' === $item['type'];
$data = isset( $s['pre'] ) ? ' data-pre' : '';
$want = isset( $s['pre'] ) ? 'প্রি-অর্ডার করতে চাই' : 'নিতে চাই';
if ( $many ) {
	$attr = array_key_first( $s['attrs'] );
	$rows = [];
	foreach ( $item['sizes'] as $x ) {
		$rows[] = [ 'variation_id' => $x['id'], 'attributes' => $x['attrs'], 'display_price' => $x['price'], 'display_regular_price' => $x['was'] ?: $x['price'], 'is_in_stock' => $x['in'], 'is_purchasable' => $x['in'], 'variation_is_active' => $x['in'], 'variation_is_visible' => true, 'price_html' => '', 'availability_html' => '', 'variation_description' => '', 'sku' => $x['sku'], 'image' => false, 'min_qty' => 1, 'max_qty' => '' ];
	}
	$data .= ' data-product_id="' . $product->get_id() . '" data-product_variations="' . wc_esc_json( wp_json_encode( $rows ) ) . '"';
}
do_action( 'woocommerce_before_add_to_cart_form' );
// phpcs:disable WordPress.Security.EscapeOutput
?>
<form class="<?php echo $many ? 'variations_form cart' : 'cart'; ?>" id="nr-buy" action="<?php echo esc_url( apply_filters( 'woocommerce_add_to_cart_form_action', $product->get_permalink() ) ); ?>" method="post" enctype="multipart/form-data"<?php echo $data; ?> data-name="<?php echo esc_attr( $item['name'] ); ?>" data-label="<?php echo esc_attr( $s['label'] ); ?>" data-price="<?php echo esc_attr( $s['price'] ); ?>" data-was="<?php echo esc_attr( $s['was'] ); ?>">
	<?php
	if ( $many && ! $item['one'] ) {
		echo '<fieldset class="sizes"><legend>সাইজ</legend><div class="sizes-in">';
		foreach ( $item['sizes'] as $i => $x ) {
			$pic = nr_pic( $x, true );
			echo '<label class="size"><input type="radio" name="' . esc_attr( $attr ) . '" value="' . esc_attr( $x['attrs'][ $attr ] ) . '" data-id="' . (int) $x['id'] . '" data-label="' . esc_attr( $x['label'] ) . '" data-price="' . esc_attr( $x['price'] ) . '" data-was="' . esc_attr( $x['was'] ) . '" data-pic="' . esc_url( $pic[0] ) . '" data-cut="' . (int) $pic[3] . '" data-high="' . (int) $pic[4] . '"' . checked( $i, $item['at'], false ) . disabled( $x['in'], false, false ) . '><span>' . esc_html( $x['label'] ) . ( $x['in'] ? '' : '<small>স্টকে নেই</small>' ) . '</span></label>';
		}
		echo '</div></fieldset>';
	} elseif ( $many ) {
		echo '<input type="hidden" name="' . esc_attr( $attr ) . '" value="' . esc_attr( $s['attrs'][ $attr ] ) . '">';
	}
	// single_variation_wrap নামটা Modern Cart-এর মতো প্লাগইন খোঁজে
	echo $many ? '<div class="single_variation_wrap">' : '';
	do_action( 'woocommerce_before_add_to_cart_button' );
	?>
	<div class="buy-row">
		<?php woocommerce_quantity_input( [ 'min_value' => 1, 'max_value' => $product->get_max_purchase_quantity(), 'input_value' => 1 ] ); ?>
		<button type="submit" class="btn btn-main single_add_to_cart_button button alt"<?php echo $many ? '' : ' name="add-to-cart" value="' . (int) $product->get_id() . '"'; ?>><?php echo esc_html( $product->single_add_to_cart_text() ); ?></button>
		<a class="btn btn-line" data-wa-one href="<?php echo esc_url( nr_wa( "আসসালামু আলাইকুম, {$args['full']} {$want}।" ) ); ?>"><?php echo nr_known( 'wa' ); ?>WhatsApp-এ নিন</a>
	</div>
	<?php if ( $many ) : // script ছাড়া নম্বর খালি থাকে, তখন inc/woo.php সাইজ দেখে মিলিয়ে দেয় ?>
	<input type="hidden" name="add-to-cart" value="<?php echo (int) $product->get_id(); ?>">
	<input type="hidden" name="product_id" value="<?php echo (int) $product->get_id(); ?>">
	<input type="hidden" name="variation_id" class="variation_id" value="<?php echo $item['one'] ? (int) $s['id'] : ''; ?>">
	<?php
	endif;
	do_action( 'woocommerce_after_add_to_cart_button' );
	echo $many ? '</div>' : '';
	?>
	<p class="said" role="status"></p>
</form>
<?php
do_action( 'woocommerce_after_add_to_cart_form' );
