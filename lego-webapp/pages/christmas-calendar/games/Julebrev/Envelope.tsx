import cx from 'classnames';
import styles from './Julebrev.module.css';
import Sparks from './Sparks';
import StampArt from './StampArt';
import { borderColors } from './borders';
import type { Border, Stamp } from './mailbag';

type Props = {
  /** Out of the mailbox and opened, or closed and into the mailbox */
  way: 'open' | 'send';
  to: string;
  stamp: Stamp;
  border: Border;
};

const Envelope = ({ way, to, stamp, border }: Props) => (
  <div
    className={cx(styles.envelope, way === 'open' ? styles.open : styles.send)}
    style={borderColors(border)}
    aria-hidden
  >
    <Sparks className={styles.slotSparks} />
    <div className={styles.flight}>
      <div className={styles.turn}>
        <div className={styles.front}>
          <StampArt stamp={stamp} className={styles.postage} />
          <span className={styles.postmark}>24. DES</span>
          <span className={styles.address}>
            <small>Til</small>
            {to}
          </span>
        </div>
        <div className={styles.back}>
          <span className={styles.lining} />
          <span className={styles.sheet} />
          <span className={styles.pocket} />
          <span className={styles.flap} />
          <span className={styles.seal}>
            <i>★</i>
            <i>★</i>
          </span>
        </div>
      </div>
      <Sparks className={styles.sealSparks} />
    </div>
  </div>
);

export default Envelope;
