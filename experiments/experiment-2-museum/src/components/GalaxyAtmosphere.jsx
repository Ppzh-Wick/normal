// The observatory uses the still frame rendered from the Galaxy shader.
// Painting the existing image avoids a GPU stall on the first scroll into view.
export default function GalaxyAtmosphere(){
 return <div className="galaxy-atmosphere" aria-hidden="true">
  <div className="galaxy-nebula"/>
  <div className="galaxy-static"/>
  <div className="galaxy-reading-shade"/>
 </div>;
}
