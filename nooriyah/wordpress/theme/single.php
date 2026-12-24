<?php
defined( 'ABSPATH' ) || exit;
get_header();
while ( have_posts() ) :
	the_post();
	?>
<article class="container">
	<div class="page-head"><h1><?php the_title(); ?></h1><p><?php echo esc_html( nr_digits( get_the_date( 'd/m/Y' ) ) ); ?></p></div>
	<div class="text"><?php the_post_thumbnail( 'large' ); the_content(); wp_link_pages(); ?></div>
	<?php
	if ( comments_open() || get_comments_number() ) {
		echo '<div class="text">';
		comments_template();
		echo '</div>';
	}
	?>
</article>
	<?php
endwhile;
get_footer();
