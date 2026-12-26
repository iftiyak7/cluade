<?php
defined( 'ABSPATH' ) || exit;
$nr_bar = nr_buybar_item();
?>
</main>
<?php if ( ! $nr_bar && ! nr_on_help() && ! ( function_exists( 'is_cart' ) && ( is_cart() || is_checkout() ) ) ) : ?>
<section class="order container" aria-labelledby="order-h">
	<div class="order-in">
		<picture><source media="(min-width: 60rem)" srcset="<?php echo esc_url( NR_URI . '/assets/img/order-wide.webp' ); ?>"><?php echo nr_img( 'order-phone', '', 'loading="lazy"' ); // phpcs:ignore ?></picture>
		<div class="order-copy">
			<h2 id="order-h">ফোনেই অর্ডার করতে চান?</h2>
			<p>কল ধরি <?php echo esc_html( nr_opt( 'hours' ) ); ?>। WhatsApp-এ যেকোনো সময় লিখে রাখুন।</p>
		</div>
		<div class="acts">
			<a class="btn btn-main" href="<?php echo esc_url( nr_wa( 'আসসালামু আলাইকুম, NOORIYAH থেকে অর্ডার করতে চাই।' ) ); ?>"><?php echo nr_known( 'wa' ); // phpcs:ignore ?>WhatsApp-এ অর্ডার</a>
			<a class="btn btn-line" href="<?php echo esc_url( nr_tel() ); ?>"><?php echo nr_icon( 'phone' ) . esc_html( nr_opt( 'phone' ) ); // phpcs:ignore ?></a>
		</div>
	</div>
</section>
<?php
endif;
// ফুটার দুই ভাষার পেজেই English-এ। দোকানদারের নিজের লেখা অভিধানে না থাকলে যেমন আছে তেমনই দেখায়।
$nr_col = function ( $title, $links, $class = '' ) {
	if ( ! $links ) {
		return '';
	}
	$html = '';
	foreach ( $links as $l ) {
		$html .= '<li><a href="' . esc_url( $l[0] ) . '"' . ( empty( $l[2] ) ? '' : ' aria-current="page"' ) . '>' . esc_html( nr_english( $l[1] ) ) . '</a></li>';
	}
	return '<nav class="foot-col' . $class . '" aria-label="' . esc_attr( $title ) . '"><h2>' . esc_html( $title ) . "</h2><ul>$html</ul></nav>";
};
$nr_shop = [];
if ( function_exists( 'nr_cats' ) ) {
	foreach ( nr_cats() as $c ) {
		$nr_shop[] = [ $c['url'], $c['name'] ];
	}
	$nr_shop[] = [ nr_shop_url(), 'All products' ];
}
$nr_info = nr_menu_links( 'footer', [ 'about', 'contact', 'terms', 'privacy' ] );
$nr_seen = array_map( 'untrailingslashit', array_column( $nr_info, 0 ) );
$nr_help = array_filter( array_merge( nr_links( [ 'track', 'complaint', 'verify', 'returns' ] ), function_exists( 'nr_cart_url' ) ? [ [ nr_cart_url(), 'Your cart' ] ] : [] ), function ( $l ) use ( $nr_seen ) {
	return ! in_array( untrailingslashit( $l[0] ), $nr_seen, true );
} );
if ( function_exists( 'nr_points' ) && nr_points()['on'] ) {
	$nr_help[] = [ nr_account_url(), 'My account and points' ];
}
$nr_help[] = [ nr_wa( 'আসসালামু আলাইকুম, একটা কথা জানতে চাই।' ), 'Ask on WhatsApp' ];
?>
<footer class="foot" lang="en">
	<div class="container">
		<div class="foot-in">
			<div class="foot-brand">
				<?php echo nr_img( 'logo-white', 'NOORIYAH', 'loading="lazy"' ); // phpcs:ignore ?>
				<p>Honey, ghani mustard oil, gur, spices and nuts. Open the parcel at your door and check it first.</p>
				<ul class="leaves">
					<?php
					foreach ( [ 'facebook' => 'Facebook', 'instagram' => 'Instagram' ] as $k => $name ) {
						if ( nr_opt( $k ) ) {
							echo '<li><a href="' . esc_url( nr_opt( $k ) ) . '" aria-label="NOORIYAH on ' . esc_attr( $name ) . '">' . nr_icon( $k ) . '</a></li>'; // phpcs:ignore
						}
					}
					?>
					<li><a href="<?php echo esc_url( nr_wa( 'আসসালামু আলাইকুম, একটা কথা জানতে চাই।' ) ); ?>" aria-label="NOORIYAH on WhatsApp"><?php echo nr_known( 'wa' ); // phpcs:ignore ?></a></li>
				</ul>
			</div>
			<?php echo $nr_col( 'Shop by', $nr_shop, ' two' ) . $nr_col( 'Information', $nr_info ) . $nr_col( 'Help', $nr_help ); // phpcs:ignore ?>
		</div>
		<address>
			<?php
			$nr_place = nr_icon( 'pin' ) . '<span>' . esc_html( nr_english( nr_opt( 'address' ) ) ) . '</span>';
			echo nr_opt( 'map' ) ? '<a href="' . esc_url( nr_opt( 'map' ) ) . "\">$nr_place</a>" : "<div>$nr_place</div>"; // phpcs:ignore
			?>
			<a href="<?php echo esc_url( nr_tel() ); ?>"><?php echo nr_icon( 'phone' ); // phpcs:ignore ?><span><?php echo esc_html( nr_opt( 'phone' ) ); ?></span></a>
			<?php if ( nr_opt( 'email' ) ) : ?>
			<a href="mailto:<?php echo esc_attr( nr_opt( 'email' ) ); ?>"><?php echo nr_icon( 'mail' ); // phpcs:ignore ?><span><?php echo esc_html( nr_opt( 'email' ) ); ?></span></a>
			<?php endif; ?>
		</address>
		<small>© <?php echo esc_html( wp_date( 'Y' ) ); ?> NOORIYAH. All rights reserved.</small>
	</div>
</footer>
<?php if ( $nr_bar ) : ?>
<div class="buybar"><p data-bb><?php echo nr_price( $nr_bar['sizes'][ $nr_bar['at'] ] ); // phpcs:ignore ?></p><button class="btn btn-main" type="submit" form="nr-buy" data-buy-now<?php echo 'simple' === $nr_bar['type'] ? ' name="add-to-cart" value="' . (int) $nr_bar['sizes'][ $nr_bar['at'] ]['id'] . '"' : ''; ?>><?php echo isset( $nr_bar['sizes'][ $nr_bar['at'] ]['pre'] ) ? 'প্রি-অর্ডার করুন' : 'ব্যাগে রাখুন'; ?></button></div>
<?php elseif ( function_exists( 'nr_ordering' ) && nr_ordering() ) : ?>
<div class="buybar orderbar"><p><small>মোট</small><?php echo nr_order_sum(); // phpcs:ignore ?></p><button class="btn btn-main" type="button" data-order>অর্ডার করুন</button></div>
<?php else : ?>
<nav class="thumbbar" aria-label="দ্রুত মেনু">
	<a href="<?php echo esc_url( home_url( '/' ) ); ?>"<?php echo is_front_page() ? ' aria-current="page"' : ''; ?>><?php echo nr_icon( 'home' ); // phpcs:ignore ?>হোম</a>
	<a href="<?php echo esc_url( nr_shop_url() ); ?>"<?php echo function_exists( 'is_woocommerce' ) && is_woocommerce() ? ' aria-current="page"' : ''; ?>><?php echo nr_icon( 'shelf' ); // phpcs:ignore ?>দোকান</a>
	<a href="<?php echo esc_url( nr_cart_url() ); ?>"<?php echo function_exists( 'is_cart' ) && ( is_cart() || is_checkout() ) ? ' aria-current="page"' : ''; ?> data-bag-link><?php echo nr_icon( 'bag' ); // phpcs:ignore ?>ব্যাগ<span class="count nr-count" data-n="0">০</span></a>
	<a href="<?php echo esc_url( nr_wa( 'আসসালামু আলাইকুম, একটা কথা জানতে চাই।' ) ); ?>"><?php echo nr_known( 'wa' ); // phpcs:ignore ?>WhatsApp</a>
	<button type="button" data-open="menu"><?php echo nr_icon( 'menu' ); // phpcs:ignore ?>মেনু</button>
</nav>
<?php endif; ?>
<?php if ( function_exists( 'is_cart' ) && ! is_cart() && ! is_checkout() && ! is_account_page() && ! nr_on_help() ) : ?>
<a class="jar" href="<?php echo esc_url( nr_cart_url() ); ?>" data-bag-link data-jar><?php echo nr_known( 'jar' ); // phpcs:ignore ?></a>
<?php endif; ?>
<?php if ( function_exists( 'nr_side_here' ) && nr_side_here() ) : ?>
<dialog class="sidebag" id="sidebag" aria-labelledby="bag-h"<?php echo nr_opt( 'side_open' ) ? ' data-auto' : ''; ?>>
	<div class="bag-head"><h2 id="bag-h">আপনার ব্যাগ</h2><span class="bag-n" data-bag-n hidden></span><button class="tool" type="button" data-close aria-label="বন্ধ করুন"><?php echo nr_icon( 'x' ); // phpcs:ignore ?></button></div>
	<p class="bag-said" role="alert" hidden></p>
	<?php echo nr_road() . nr_bag_html( '', false, true ); // phpcs:ignore ?>
	<p class="bag-wait">ব্যাগ খুলছি…</p>
	<p class="visually-hidden" role="status" data-say></p>
</dialog>
<?php endif; ?>
<dialog class="search" id="search" aria-label="পণ্য খুঁজুন">
	<form class="search-top" id="search-form" action="<?php echo esc_url( home_url( '/' ) ); ?>">
		<input id="q" type="search" name="s" autocomplete="off" enterkeyhint="search" aria-label="পণ্যের নাম" placeholder="মধু, tel, chia…">
		<input type="hidden" name="post_type" value="product">
		<button class="tool" type="button" data-close aria-label="বন্ধ করুন"><?php echo nr_icon( 'x' ); // phpcs:ignore ?></button>
	</form>
	<div class="past" id="past" hidden><p><b>আগে যা খুঁজেছেন</b><button type="button" data-forget>মুছে দিন</button></p><ul></ul></div>
	<ul class="hits" id="hits"></ul>
	<p class="nohit" id="finding" hidden>খুঁজছি…</p>
	<p class="nohit" id="nohit" hidden>এই নামে কিছু পেলাম না। WhatsApp-এ <?php echo esc_html( nr_opt( 'phone' ) ); ?> নম্বরে জিজ্ঞেস করুন, থাকলে বলে দেব।</p>
	<p class="visually-hidden" role="status" id="hit-count"></p>
</dialog>
<dialog class="menu" id="menu" aria-label="মেনু">
	<div class="search-top"><b>মেনু</b><button class="tool" type="button" data-close aria-label="বন্ধ করুন"><?php echo nr_icon( 'x' ); // phpcs:ignore ?></button></div>
	<ul>
		<?php if ( ! nr_in_menu( home_url( '/' ) ) ) : ?>
		<li><a href="<?php echo esc_url( home_url( '/' ) ); ?>">হোম<?php echo nr_icon( 'right' ); // phpcs:ignore ?></a></li>
		<?php endif; ?>
		<?php echo nr_menu( 'primary', [ 'shop', 'verify', 'about', 'contact', 'returns' ], nr_icon( 'right' ) ); // phpcs:ignore ?>
		<?php if ( ! nr_in_menu( nr_cart_url() ) ) : ?>
		<li><a href="<?php echo esc_url( nr_cart_url() ); ?>">আপনার ব্যাগ<?php echo nr_icon( 'right' ); // phpcs:ignore ?></a></li>
		<?php endif; ?>
		<?php
		foreach ( nr_links( [ 'track', 'complaint' ] ) as $l ) {
			echo nr_in_menu( $l[0] ) ? '' : '<li><a href="' . esc_url( $l[0] ) . '"' . ( $l[2] ? ' aria-current="page"' : '' ) . '>' . esc_html( $l[1] ) . nr_icon( 'right' ) . '</a></li>'; // phpcs:ignore
		}
		?>
		<?php echo function_exists( 'nr_points_link' ) ? nr_points_link( nr_icon( 'right' ) ) : ''; // phpcs:ignore ?>
		<?php echo nr_has_english() ? '<li>' . nr_lang_link( '', nr_icon( 'right' ) ) . '</li>' : ''; // phpcs:ignore ?>
	</ul>
	<div class="menu-call"><a class="btn btn-main" href="<?php echo esc_url( nr_tel() ); ?>"><?php echo nr_icon( 'phone' ) . esc_html( nr_opt( 'phone' ) ); // phpcs:ignore ?></a><p>কল ধরি <?php echo esc_html( nr_opt( 'hours' ) ); ?></p></div>
</dialog>
<p class="visually-hidden" role="status" id="say"></p>
<?php wp_footer(); ?>
</body>
</html>
