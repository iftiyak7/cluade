<?php defined( 'ABSPATH' ) || exit; ?><!DOCTYPE html>
<html <?php language_attributes(); ?>>
<head>
<meta charset="<?php bloginfo( 'charset' ); ?>">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<?php wp_head(); ?>
</head>
<body <?php body_class(); ?>>
<?php wp_body_open(); ?>
<a class="skip" href="#main">মূল লেখায় যান</a>
<?php $nr_nav = nr_menu( 'primary', [ 'shop', 'verify', 'about', 'contact' ] ); ?>
<header class="top<?php echo substr_count( $nr_nav, '<a ' ) > 6 ? ' top-many' : ''; ?>">
	<div class="container top-in">
		<a class="logo" href="<?php echo esc_url( home_url( '/' ) ); ?>" aria-label="NOORIYAH, হোমে যান"><?php echo nr_img( 'logo-white' ); // phpcs:ignore ?></a>
		<a class="find" href="<?php echo esc_url( nr_shop_url() ); ?>" role="button" data-open="search"><?php echo nr_icon( 'search' ); // phpcs:ignore ?><span>মধু, তেল, গুড় খুঁজুন</span></a>
		<nav aria-label="প্রধান মেনু"><?php echo $nr_nav; // phpcs:ignore ?></nav>
		<?php if ( nr_page( 'track' ) && false === strpos( $nr_nav, (string) get_permalink( nr_page( 'track' ) ) ) ) : ?>
		<a class="tool track-link" href="<?php echo esc_url( get_permalink( nr_page( 'track' ) ) ); ?>"><?php echo nr_icon( 'truck' ); // phpcs:ignore ?><span class="txt">অর্ডার ট্র্যাক</span></a>
		<?php endif; ?>
		<?php echo nr_lang_link( 'tool lang' ); // phpcs:ignore ?>
		<a class="tool bag-link" href="<?php echo esc_url( nr_cart_url() ); ?>" aria-label="ব্যাগ" data-bag-link><?php echo nr_icon( 'bag' ); // phpcs:ignore ?><span class="txt">ব্যাগ</span><span class="count nr-count" data-n="0">০</span></a>
	</div>
</header>
<main id="main">
