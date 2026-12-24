<?php
/** admin-এ পেজের ভেতরে বাড়তি কিছু লিখলে সেটা নিচে দেখায়। */
defined( 'ABSPATH' ) || exit;
while ( have_posts() ) {
	the_post();
	if ( trim( get_the_content() ) ) {
		echo '<div class="container sec"><div class="text">';
		the_content();
		echo '</div></div>';
	}
}
