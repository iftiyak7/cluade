<?php
/** admin-এ পেজের ভেতরে বাড়তি কিছু লিখলে সেটা নিচে দেখায়। */
defined( 'ABSPATH' ) || exit;
while ( have_posts() ) {
	the_post();
	// Elementor খোলার সময় জায়গাটা খালি হলেও লাগে, না পেলে editor খোলে না
	if ( trim( get_the_content() ) || nr_in_builder() ) {
		echo '<div class="container sec"><div class="text">';
		the_content();
		echo '</div></div>';
	}
}
