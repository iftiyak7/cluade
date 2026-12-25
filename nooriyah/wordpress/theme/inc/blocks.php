<?php
/** Elementor-এর ব্লকগুলো। ঘর আর আঁকার নিয়ম inc/home.php-এর nr_blocks() থেকে আসে, এখানে শুধু Elementor-এর ভাষায় বলা। */
defined( 'ABSPATH' ) || exit;

use Elementor\Controls_Manager as C;

abstract class NR_Block extends \Elementor\Widget_Base {
	const NR = '';

	public function get_name() {
		return 'nr-' . static::NR;
	}
	public function get_title() {
		return nr_blocks()[ static::NR ]['title'];
	}
	public function get_icon() {
		return nr_blocks()[ static::NR ]['icon'];
	}
	public function get_categories() {
		return [ 'nooriyah' ];
	}
	public function get_keywords() {
		return [ 'nooriyah', 'নুরিয়াহ', static::NR ];
	}
	// দাম আর স্টক বদলায়, তাই Elementor যেন আঁকা জিনিসটা জমিয়ে না রাখে
	protected function is_dynamic_content(): bool {
		return true;
	}
	public function has_widget_inner_wrapper(): bool {
		return false;
	}

	protected function register_controls() {
		$this->start_controls_section( 'nr_main', [ 'label' => $this->get_title() ] );
		$start = nr_block_start( static::NR );
		foreach ( nr_blocks()[ static::NR ]['fields'] as $k => $f ) {
			$when = 'rows' === $f[0] ? ( $f[5] ?? [] ) : ( 'pick' === $f[0] ? [] : ( $f[3] ?? [] ) );
			$this->add_control( $k, self::control( $f ) + [ 'default' => $start[ $k ] ] + ( $when ? [ 'condition' => $when ] : [] ) );
		}
		$this->end_controls_section();
	}

	private static function control( $f ) {
		$c = [ 'label' => $f[1], 'label_block' => true, 'dynamic' => [ 'active' => false ] ];
		if ( ! empty( $f[2] ) ) {
			$c['description'] = $f[2];
		}
		switch ( $f[0] ) {
			case 'area':
				return $c + [ 'type' => C::TEXTAREA, 'rows' => 3 ];
			case 'url':
				return $c + [ 'type' => C::URL, 'options' => [ 'url' ], 'placeholder' => 'https://' ];
			case 'image':
				return $c + [ 'type' => C::MEDIA, 'media_types' => [ 'image' ] ];
			case 'icon':
				return $c + [ 'type' => C::SELECT, 'options' => [ 'cash' => 'টাকা', 'truck' => 'গাড়ি', 'shield' => 'ঢাল', 'lab' => 'ল্যাব', 'open' => 'খোলা বাক্স', 'check' => 'টিক', 'phone' => 'ফোন', 'bag' => 'ব্যাগ' ], 'default' => 'check' ];
			case 'product':
				return $c + [ 'type' => C::SELECT2, 'options' => nr_product_choices(), 'default' => '0' ];
			case 'cat':
				return $c + [ 'type' => C::SELECT, 'options' => self::cats() ];
			case 'cats':
				return $c + [ 'type' => C::SELECT2, 'multiple' => true, 'options' => self::cats() ];
			case 'pick':
				return $c + [ 'type' => C::SELECT, 'options' => $f[3] ];
			case 'number':
				return $c + [ 'type' => C::NUMBER, 'min' => 1, 'max' => 24 ];
			case 'hidden':
				return [ 'type' => C::HIDDEN ];
			case 'rows':
				$r = new \Elementor\Repeater();
				foreach ( $f[3] as $k => $x ) {
					$r->add_control( $k, self::control( $x ) );
				}
				return $c + [ 'type' => C::REPEATER, 'fields' => $r->get_controls(), 'title_field' => self::row_title( $f[4], $f[3][ $f[4] ][0] ) ];
		}
		return $c + [ 'type' => C::TEXT ];
	}
	private static function cats() {
		return wp_list_pluck( nr_cats(), 'name' );
	}
	/** সারির মাথায় কী লেখা থাকবে। পণ্য আর ক্যাটাগরির বেলায় নম্বরের বদলে নাম। */
	private static function row_title( $k, $type ) {
		if ( ! in_array( $type, [ 'product', 'cat' ], true ) ) {
			return "{{{ $k.replace( /</g, '&lt;' ) }}}";
		}
		$names = 'cat' === $type ? self::cats() : nr_product_choices();
		return '<# var nr = ' . wp_json_encode( (object) array_map( 'esc_html', $names ), JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_UNICODE ) . "; #>{{{ nr[ $k ] || '' }}}";
	}

	protected function render() {
		$html = nr_block( static::NR, $this->get_settings_for_display(), 'nr-' . $this->get_id() );
		if ( '' === $html && nr_editing() ) {
			$html = '<div class="container"><p class="builder-note"><b>' . esc_html( $this->get_title() ) . '</b>: বাঁ পাশ থেকে কিছু যোগ করলে এখানে দেখাবে।</p></div>';
		}
		echo $html; // phpcs:ignore WordPress.Security.EscapeOutput
	}

	/** Search আর SEO প্লাগইনের জন্য পেজের সাধারণ লেখা: শুধু শিরোনাম আর কথাগুলো। */
	public function render_plain_content() {
		$v = nr_block_values( nr_blocks()[ static::NR ]['fields'], $this->get_settings_for_display() );
		if ( ! empty( $v['heading'] ) ) {
			echo '<h2>' . esc_html( nr_fill( $v['heading'] ) ) . "</h2>\n";
		}
		foreach ( $v['slides'] ?? $v['items'] ?? [] as $r ) {
			$head = $r['heading'] ?? $r['title'] ?? $r['name'] ?? '';
			echo $head ? '<h3>' . esc_html( nr_fill( $head ) ) . "</h3>\n" : '';
			echo empty( $r['text'] ) ? '' : '<p>' . esc_html( nr_fill( $r['text'] ) ) . "</p>\n";
		}
	}
}

class NR_Block_Slider extends NR_Block {
	const NR = 'slider';
}
class NR_Block_Facts extends NR_Block {
	const NR = 'facts';
}
class NR_Block_Cats extends NR_Block {
	const NR = 'cats';
}
class NR_Block_Products extends NR_Block {
	const NR = 'products';
}
class NR_Block_Promos extends NR_Block {
	const NR = 'promos';
}
class NR_Block_Assure extends NR_Block {
	const NR = 'assure';
}
class NR_Block_Reviews extends NR_Block {
	const NR = 'reviews';
}
