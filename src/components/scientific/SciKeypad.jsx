import { useLanguage } from '../../context/LanguageContext.jsx';

/**
 * Scientific calculator keypad.
 * Left: scientific function groups. Right: classic arithmetic pad.
 */
export default function SciKeypad({ onInsert, onAction }) {
  const { t } = useLanguage();
  const k = (name) => t(`scientific.keys.${name}`);

  const sciGroups = [
    {
      label: t('scientific.groups.trig'),
      keys: [
        { label: k('sin'), insert: 'sin(' },
        { label: k('cos'), insert: 'cos(' },
        { label: k('tan'), insert: 'tan(' },
        { label: k('cot'), insert: 'cot(' },
        { label: k('sec'), insert: 'sec(' },
        { label: k('csc'), insert: 'csc(' },
        { label: k('asin'), insert: 'asin(' },
        { label: k('acos'), insert: 'acos(' },
        { label: k('atan'), insert: 'atan(' },
        { label: k('acot'), insert: 'acot(' },
        { label: k('sinh'), insert: 'sinh(' },
        { label: k('cosh'), insert: 'cosh(' },
      ],
    },
    {
      label: t('scientific.groups.functions'),
      keys: [
        { label: k('tanh'), insert: 'tanh(' },
        { label: k('log'), insert: 'log10(' },
        { label: k('ln'), insert: 'log(' },
        { label: k('logBase'), insert: 'logb(' },
        { label: k('exp'), insert: 'exp(' },
        { label: k('reciprocal'), action: 'reciprocal' },
        { label: k('square'), insert: '^2' },
        { label: k('cube'), insert: '^3' },
        { label: k('power'), insert: '^' },
        { label: k('sqrt'), insert: 'sqrt(' },
        { label: k('cbrt'), insert: 'cbrt(' },
        { label: k('nthRoot'), insert: 'nthRoot(' },
      ],
    },
    {
      label: t('scientific.groups.powers'),
      keys: [
        { label: k('factorial'), insert: '!' },
        { label: k('abs'), insert: 'abs(' },
        { label: k('percent'), insert: '%' },
        { label: k('modulo'), insert: 'mod(' },
        { label: k('combinations'), insert: 'combinations(' },
        { label: k('permutations'), insert: 'permutations(' },
      ],
    },
    {
      label: t('scientific.groups.constants'),
      keys: [
        { label: k('pi'), insert: 'pi' },
        { label: k('e'), insert: 'e' },
        { label: k('phi'), insert: 'phi' },
        { label: k('scientificNotation'), insert: 'E' },
        { label: k('sign'), action: 'sign' },
        { label: k('ans'), action: 'ans' },
      ],
    },
  ];

  return (
    <div className="sci-keypad">
      <div className="sci-sci-keys">
        {sciGroups.map((group) => (
          <div className="sci-key-group" key={group.label}>
            <div className="sci-key-group-label">{group.label}</div>
            <div className="sci-key-grid">
              {group.keys.map((key) => (
                <button
                  key={key.label}
                  type="button"
                  className="sci-key"
                  onClick={() => (key.insert ? onInsert(key.insert) : onAction(key.action))}
                >
                  {key.label}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="sci-basic-keys">
        <div className="sci-key-grid basic">
          <button type="button" className="sci-key util" onClick={() => onInsert('(')}>{k('parenthesisOpen')}</button>
          <button type="button" className="sci-key util" onClick={() => onInsert(')')}>{k('parenthesisClose')}</button>
          <button type="button" className="sci-key util danger" onClick={() => onAction('clear')}>{t('scientific.clear')}</button>
          <button type="button" className="sci-key util" onClick={() => onAction('backspace')} aria-label={t('scientific.backspace')}>⌫</button>

          <button type="button" className="sci-key digit" onClick={() => onInsert('7')}>7</button>
          <button type="button" className="sci-key digit" onClick={() => onInsert('8')}>8</button>
          <button type="button" className="sci-key digit" onClick={() => onInsert('9')}>9</button>
          <button type="button" className="sci-key op" onClick={() => onInsert('/')}>÷</button>

          <button type="button" className="sci-key digit" onClick={() => onInsert('4')}>4</button>
          <button type="button" className="sci-key digit" onClick={() => onInsert('5')}>5</button>
          <button type="button" className="sci-key digit" onClick={() => onInsert('6')}>6</button>
          <button type="button" className="sci-key op" onClick={() => onInsert('*')}>×</button>

          <button type="button" className="sci-key digit" onClick={() => onInsert('1')}>1</button>
          <button type="button" className="sci-key digit" onClick={() => onInsert('2')}>2</button>
          <button type="button" className="sci-key digit" onClick={() => onInsert('3')}>3</button>
          <button type="button" className="sci-key op" onClick={() => onInsert('-')}>−</button>

          <button type="button" className="sci-key digit" onClick={() => onInsert('0')}>0</button>
          <button type="button" className="sci-key digit" onClick={() => onInsert('.')}>.</button>
          <button type="button" className="sci-key equals" onClick={() => onAction('equals')}>＝</button>
          <button type="button" className="sci-key op" onClick={() => onInsert('+')}>+</button>
        </div>
      </div>
    </div>
  );
}
