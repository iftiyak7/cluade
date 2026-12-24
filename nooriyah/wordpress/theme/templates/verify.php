<?php
/** Template Name: NOORIYAH: যাচাই ও ফেরত */
defined( 'ABSPATH' ) || exit;
get_header();
$returns = nr_page( 'returns' );
$tested  = function_exists( 'nr_tested' ) ? nr_tested() : [];
// phpcs:disable WordPress.Security.EscapeOutput
?>
<div class="container page-head"><h1>যাচাই করে নিন</h1><p>আমাদের কথা বিশ্বাস করতে হবে না। হাতে নিয়ে নিজে মিলিয়ে দেখুন, না মিললে ফেরত দিন।</p></div>
<section class="container" aria-labelledby="steps-h">
	<h2 class="visually-hidden" id="steps-h">প্যাকেট এলে চারটা কাজ</h2>
	<ol class="steps">
		<li><b>সামনেই খুলুন</b>ডেলিভারিকর্মীর সামনে প্যাকেট খুলে দেখা আপনার অধিকার।</li>
		<li><b>মিলিয়ে দেখুন</b>পণ্য, পরিমাণ, সিল আর বোতল বা জার ঠিক আছে কি না।</li>
		<li><b>ভিডিও রাখুন</b>খোলার ছোট একটা ভিডিও থাকলে যেকোনো অভিযোগ দ্রুত মেটে।</li>
		<li><b>না মিললে ফেরত</b>ভাঙা, লিক বা ভুল হলে তখনই ফেরত দিন, কোনো চার্জ নেই।</li>
	</ol>
</section>
<?php if ( $tested ) : ?>
<section class="sec" aria-labelledby="lab-h"><div class="container lab-in">
	<div class="lab-copy"><h2 id="lab-h">ল্যাবে পরীক্ষিত <?php echo nr_bn( count( $tested ) ); ?>টা</h2><p>পরীক্ষা হয়েছে যশোর বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয়ের ল্যাবে। ল্যাবের কথা শুধু এই <?php echo nr_bn( count( $tested ) ); ?>টা পণ্যের জন্য, বাকিগুলোর জন্য নয়।</p></div>
	<ul class="tested">
	<?php
	foreach ( $tested as $item ) {
		$s = $item['sizes'][ $item['pick'] ];
		echo '<li><a class="tpic" href="' . esc_url( $s['url'] ) . '" tabindex="-1" aria-hidden="true">' . nr_pic_html( $s ) . '</a><a class="tname" href="' . esc_url( $s['url'] ) . '">' . esc_html( $item['name'] ) . '</a>' . ( $item['gone'] ? '<span class="gone-t">এখন স্টকে নেই</span>' : nr_price( $s ) ) . '</li>';
	}
	?>
	</ul>
</div></section>
<?php endif; ?>
<section class="sec tint" aria-labelledby="normal-h"><div class="container normal-in">
	<header><h2 id="normal-h">এগুলো স্বাভাবিক</h2><p>শুধু এই কারণে ফেরত হয় না, কারণ এতে পণ্যের দোষ নেই।</p></header>
	<div class="folds">
	<?php
	foreach ( nr_known( 'normal' ) as $i => $n ) {
		echo nr_fold( $n[0], '<p>' . esc_html( $n[1] ) . '</p><p>' . esc_html( $n[2] ) . '</p>', 0 === $i );
	}
	?>
	</div>
</div></section>
<section class="promise sec" aria-labelledby="promise-h"><div class="container">
	<div class="promise-head"><h2 id="promise-h">আর এগুলো হলে ফেরত</h2><p>উপযুক্ত কারণ মানে স্পষ্ট ছবি বা ভিডিও, আমাদের বিবরণের সাথে অমিল, অথবা ল্যাব রিপোর্টের মতো প্রমাণ।</p></div>
	<table>
		<thead><tr><th scope="col">কী হয়েছে</th><th scope="col">কতক্ষণের মধ্যে জানাবেন</th><th scope="col">কী পাবেন</th></tr></thead>
		<tbody>
		<?php
		foreach ( nr_known( 'promise' ) as list( $what, $when, $get ) ) {
			echo '<tr><th scope="row">' . esc_html( $what ) . '</th><td data-l="জানাবেন">' . esc_html( str_replace( '১০ দিন', nr_days(), $when ) ) . '</td><td data-l="পাবেন">' . esc_html( $get ) . '</td></tr>';
		}
		?>
		</tbody>
	</table>
	<div class="acts"><p>দোষ আমাদের হলে কুরিয়ার খরচও আমাদের।</p><?php echo $returns ? '<a class="btn btn-line" href="' . esc_url( get_permalink( $returns ) ) . '">পুরো নিয়মটা পড়ুন</a>' : ''; ?></div>
</div></section>
<?php
get_template_part( 'templates/extra' );
get_footer();
