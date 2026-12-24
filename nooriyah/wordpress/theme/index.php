<?php
/** ব্লগ আর অন্য তালিকা। */
defined( 'ABSPATH' ) || exit;
get_header();
$title = is_home() ? ( get_option( 'page_for_posts' ) ? get_the_title( get_option( 'page_for_posts' ) ) : 'লেখা' ) : ( is_search() ? 'খোঁজার ফল: ' . get_search_query( false ) : wp_strip_all_tags( get_the_archive_title() ) );
?>
<div class="container page-head"><h1><?php echo esc_html( $title ); ?></h1></div>
<div class="container">
<?php if ( have_posts() ) : ?>
	<ul class="posts">
	<?php
	while ( have_posts() ) :
		the_post();
		?>
		<li><a href="<?php the_permalink(); ?>"><?php the_post_thumbnail( 'medium_large', [ 'alt' => '' ] ); ?><b><?php the_title(); ?></b></a><p><?php echo esc_html( wp_trim_words( get_the_excerpt(), 24 ) ); ?></p></li>
	<?php endwhile; ?>
	</ul>
	<?php the_posts_pagination( [ 'prev_text' => 'আগের', 'next_text' => 'পরের' ] ); ?>
<?php else : ?>
	<div class="empty"><p>এখানে এখনো কিছু নেই।</p><a class="btn btn-main" href="<?php echo esc_url( nr_shop_url() ); ?>">দোকানে যান</a></div>
<?php endif; ?>
</div>
<?php
get_footer();
