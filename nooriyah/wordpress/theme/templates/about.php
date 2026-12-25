<?php
/** Template Name: NOORIYAH: আমাদের কথা */
defined( 'ABSPATH' ) || exit;
get_header();
$rows = [
	'খেজুরের গুড়'   => 'খেজুর গাছের রস। ২০২৬ সালের শীত থেকে নিজেরাই বানাই: সংগ্রহ, জ্বাল আর প্যাকিং আমাদের তদারকিতে।',
	'সরিষার তেল'    => '১০০% দেশি সরিষা, কাঠের ঘানিতে ভাঙানো, শুধু প্রথম চাপ।',
	'হলুদ গুঁড়া'    => 'বাছাই করা হলুদ কিনে নিজেরা পরিষ্কার, গুঁড়া আর প্যাক করি।',
	'মরিচের গুঁড়া'  => 'আগে বোটা ছাড়ানো, তারপর গুঁড়া।',
	'মধু'            => 'লিচু, সরিষা, কালোজিরা ফুলের মৌসুমে, গ্রামের মৌচাক আর সুন্দরবন থেকে সংগ্রহ।',
	'অলিভ অয়েল'     => 'সৌদি আরবের আল-জাওফ অঞ্চলের, আমদানি করা। আমাদের তৈরি নয়।',
];
?>
<div class="container page-head about-in">
	<div>
		<h1>জামরুলতলার দোকান, সারা দেশের জন্য খোলা</h1>
		<p>NOORIYAH যশোরের একটা খাদ্যপণ্যের ব্র্যান্ড। মধু, ঘানির সরিষার তেল, খেজুরের গুড়, খেজুর, বাদাম, বীজ আর মসলা রাখি। ছবিটা আমাদের নিজেদের দোকানের।</p>
		<p>একটা কথা মেনে চলি: পণ্যের পেজে যা জানি তা-ই লিখি, যা জানি না তা দাবি করি না।</p>
	</div>
	<figure><?php echo nr_img( 'shelves', 'NOORIYAH-এর দোকানের তাক: উপরে ৫ লিটারের সরিষার তেল, তার নিচে মরিচ ও হলুদ গুঁড়ার বয়াম' ); // phpcs:ignore ?></figure>
</div>
<section class="sec tint" aria-labelledby="who-h"><div class="container">
	<h2 id="who-h">কোনটা কীভাবে আসে</h2>
	<table>
		<thead><tr><th scope="col">পণ্য</th><th scope="col">কীভাবে</th></tr></thead>
		<tbody><?php foreach ( $rows as $what => $how ) { echo '<tr><th scope="row">' . esc_html( $what ) . '</th><td>' . esc_html( $how ) . '</td></tr>'; } ?></tbody>
	</table>
</div></section>
<?php
get_template_part( 'templates/extra' );
get_footer();
