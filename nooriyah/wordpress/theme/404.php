<?php
defined( 'ABSPATH' ) || exit;
get_header();
?>
<div class="container page-head"><h1>এই তাকটা খালি</h1><p>যে পেজ খুঁজছেন সেটা নেই বা সরানো হয়েছে। দোকান থেকে খুঁজে নিন।</p></div>
<div class="container empty"><a class="btn btn-main" href="<?php echo esc_url( nr_shop_url() ); ?>">দোকানে যান</a></div>
<?php
get_footer();
