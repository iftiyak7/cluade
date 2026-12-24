<?php
defined( 'ABSPATH' ) || exit;
if ( post_password_required() ) {
	return;
}
echo '<section id="comments">';
if ( have_comments() ) {
	echo '<h2>মন্তব্য</h2><ol class="comment-list">';
	wp_list_comments( [ 'style' => 'ol', 'avatar_size' => 0 ] );
	echo '</ol>';
	the_comments_pagination();
}
comment_form( [ 'title_reply' => 'মন্তব্য লিখুন', 'label_submit' => 'পাঠান', 'class_submit' => 'btn btn-main' ] );
echo '</section>';
