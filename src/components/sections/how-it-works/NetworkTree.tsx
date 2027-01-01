import Image from "next/image";
import { media } from "@/content/media";
import styles from "./HowItWorks.module.css";

/**
 * Step 01 of the diagram: the Solution section's tree, whole. One still of
 * that 3D scene (scripts/solution-stills.mjs), the same at every size and
 * from the first paint: nothing is swapped in over it once the page runs.
 */
export function NetworkTree() {
  const { src, width, height } = media.treeWhole;
  return (
    <div className={styles.tree} style={{ aspectRatio: `${width} / ${height}` }} data-node="">
      <Image
        className={styles.treeImage}
        src={src}
        width={width}
        height={height}
        alt="A tree on the farm with the SHASTRA tracker installed in its trunk."
        sizes="(min-width: 1240px) 26vw, (min-width: 640px) 17rem, 12rem"
      />
    </div>
  );
}
