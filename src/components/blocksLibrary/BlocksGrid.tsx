import { usePartialStore } from "../../Store";
import { ComponentDefinition } from "../../types";
import { BlockItem } from "./BlockItem";

export function BlocksGrid({ blocks }: { blocks: ComponentDefinition[] }) {
    const { insertData, setInsertIndex } = usePartialStore(
        "insertData",
        "setInsertIndex",
    );

    return (
        <div className='grid  grid-cols-[repeat(auto-fill,minmax(120px,170px))]   gap-2 justify-between'>
            {blocks.map((block) => {
                return (
                    <BlockItem
                        handleClick={() => {
                            insertData(block);
                            setInsertIndex(null);
                        }}
                        key={block.label}
                        name={block.name}
                        label={block.label}
                    />
                );
            })}
        </div>
    );
}
