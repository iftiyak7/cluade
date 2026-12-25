<?php
defined( 'ABSPATH' ) || exit;
$nr_bar = nr_buybar_item();
?>
</main>
<?php if ( ! $nr_bar && ! ( function_exists( 'is_cart' ) && ( is_cart() || is_checkout() ) ) ) : ?>
<section class="order container" aria-labelledby="order-h">
	<div class="order-in">
		<?php echo nr_img( 'hero-900', '', 'loading="lazy"' ); // phpcs:ignore ?>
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
<?php endif; ?>
<footer class="foot">
	<div class="container">
		<div class="foot-in">
			<div>
				<?php echo nr_img( 'logo-white', 'NOORIYAH', 'loading="lazy"' ); // phpcs:ignore ?>
				<address><?php echo esc_html( nr_opt( 'address' ) ); ?><br>ফোন ও WhatsApp: <?php echo esc_html( nr_opt( 'phone' ) ); ?><br><?php echo esc_html( nr_opt( 'email' ) ); ?></address>
			</div>
			<?php if ( function_exists( 'nr_cats' ) ) : ?>
			<nav aria-label="পণ্যের তাক"><ul class="two"><?php foreach ( nr_cats() as $c ) { echo '<li><a href="' . esc_url( $c['url'] ) . '">' . esc_html( $c['name'] ) . '</a></li>'; } ?></ul></nav>
			<?php endif; ?>
			<nav aria-label="দোকানের নিয়ম"><ul><?php echo nr_menu( 'footer', nr_page( 'returns' ) ? [ 'returns', 'terms', 'privacy', 'contact' ] : [ 'shop', 'terms', 'privacy', 'contact' ] ); // phpcs:ignore ?></ul></nav>
			<nav aria-label="সোশ্যাল মিডিয়া"><ul>
				<?php
				foreach ( [ 'facebook' => 'Facebook', 'instagram' => 'Instagram', 'tiktok' => 'TikTok', 'map' => 'ম্যাপে দোকান' ] as $k => $name ) {
					if ( nr_opt( $k ) ) {
						echo '<li><a href="' . esc_url( nr_opt( $k ) ) . '">' . esc_html( $name ) . '</a></li>';
					}
				}
				?>
			</ul></nav>
		</div>
		<small>© <?php echo esc_html( nr_digits( wp_date( 'Y' ) ) ); ?> নুরিয়াহ, যশোর। আমরা কখনো পিন বা ওটিপি চাই না।</small>
	</div>
</footer>
<?php if ( $nr_bar ) : ?>
<div class="buybar"><p data-bb><?php echo nr_price( $nr_bar['sizes'][ $nr_bar['at'] ] ); // phpcs:ignore ?></p><button class="btn btn-main" type="submit" form="nr-buy" data-buy-now<?php echo 'simple' === $nr_bar['type'] ? ' name="add-to-cart" value="' . (int) $nr_bar['sizes'][ $nr_bar['at'] ]['id'] . '"' : ''; ?>><?php echo isset( $nr_bar['sizes'][ $nr_bar['at'] ]['pre'] ) ? 'প্রি-অর্ডার করুন' : 'ব্যাগে রাখুন'; ?></button></div>
<?php else : ?>
<nav class="thumbbar" aria-label="দ্রুত মেনু">
	<a href="<?php echo esc_url( home_url( '/' ) ); ?>"<?php echo is_front_page() ? ' aria-current="page"' : ''; ?>><?php echo nr_icon( 'home' ); // phpcs:ignore ?>হোম</a>
	<a href="<?php echo esc_url( nr_shop_url() ); ?>"<?php echo function_exists( 'is_woocommerce' ) && is_woocommerce() ? ' aria-current="page"' : ''; ?>><?php echo nr_icon( 'shelf' ); // phpcs:ignore ?>দোকান</a>
	<a href="<?php echo esc_url( nr_cart_url() ); ?>"<?php echo function_exists( 'is_cart' ) && ( is_cart() || is_checkout() ) ? ' aria-current="page"' : ''; ?> data-bag-link><?php echo nr_icon( 'bag' ); // phpcs:ignore ?>ব্যাগ<span class="count nr-count" data-n="0">০</span></a>
	<a href="<?php echo esc_url( nr_wa( 'আসসালামু আলাইকুম, একটা কথা জানতে চাই।' ) ); ?>"><?php echo nr_known( 'wa' ); // phpcs:ignore ?>WhatsApp</a>
	<button type="button" data-open="menu"><?php echo nr_icon( 'menu' ); // phpcs:ignore ?>মেনু</button>
</nav>
<?php endif; ?>
<?php if ( function_exists( 'is_cart' ) && ! is_cart() && ! is_checkout() ) : ?>
<a class="jar" href="<?php echo esc_url( nr_cart_url() ); ?>" data-bag-link data-jar><?php echo nr_known( 'jar' ); // phpcs:ignore ?></a>
<?php endif; ?>
<dialog class="search" id="search" aria-label="পণ্য খুঁজুন">
	<form class="search-top" id="search-form" action="<?php echo esc_url( home_url( '/' ) ); ?>">
		<input id="q" type="search" name="s" autocomplete="off" enterkeyhint="search" aria-label="পণ্যের নাম" placeholder="মধু, tel, chia…">
		<input type="hidden" name="post_type" value="product">
		<button class="tool" type="button" data-close aria-label="বন্ধ করুন"><?php echo nr_icon( 'x' ); // phpcs:ignore ?></button>
	</form>
	<ul class="hits" id="hits"></ul>
	<p class="nohit" id="nohit" hidden>এই নামে কিছু পেলাম না। WhatsApp-এ <?php echo esc_html( nr_opt( 'phone' ) ); ?> নম্বরে জিজ্ঞেস করুন, থাকলে বলে দেব।</p>
	<p class="visually-hidden" role="status" id="hit-count"></p>
</dialog>
<dialog class="menu" id="menu" aria-label="মেনু">
	<div class="search-top"><b>মেনু</b><button class="tool" type="button" data-close aria-label="বন্ধ করুন"><?php echo nr_icon( 'x' ); // phpcs:ignore ?></button></div>
	<ul>
		<li><a href="<?php echo esc_url( home_url( '/' ) ); ?>">হোম<?php echo nr_icon( 'right' ); // phpcs:ignore ?></a></li>
		<?php echo nr_menu( 'primary', [ 'shop', 'verify', 'about', 'contact', 'returns' ], nr_icon( 'right' ) ); // phpcs:ignore ?>
		<li><a href="<?php echo esc_url( nr_cart_url() ); ?>">আপনার ব্যাগ<?php echo nr_icon( 'right' ); // phpcs:ignore ?></a></li>
		<?php echo nr_has_english() ? '<li>' . nr_lang_link( '', nr_icon( 'right' ) ) . '</li>' : ''; // phpcs:ignore ?>
	</ul>
	<div class="menu-call"><a class="btn btn-main" href="<?php echo esc_url( nr_tel() ); ?>"><?php echo nr_icon( 'phone' ) . esc_html( nr_opt( 'phone' ) ); // phpcs:ignore ?></a><p>কল ধরি <?php echo esc_html( nr_opt( 'hours' ) ); ?></p></div>
</dialog>
<p class="visually-hidden" role="status" id="say"></p>
<?php wp_footer(); ?>
</body>
</html>
