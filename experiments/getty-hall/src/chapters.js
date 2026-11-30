export const chapters = [
  {
    id: 'interior', number: 'I', title: 'Ship in the Box', color: '#16a147',
    masthead: ['SHIP IN', 'THE BOX'], essay: ['SAILING THE', 'SEA OF SOUND'],
    heading: 'Designing a space for music', poster: 'auditorium', detail: 'stage',
    lead: 'Stand at the edge of the stage. Seats climb in front of you, beside you, and behind the orchestra.',
    body: 'The stage is the anchor of the room. From above, the balconies read as stepped terraces. From a seat among them, the audience on the opposite side becomes part of the view.',
    close: 'As the walls rise, warm timber folds around the audience. Follow the rims of the balconies back toward the players and the scale of the room becomes easier to read.',
    model: 'The Interior', hint: 'Look into the room to see how the banks of seats gather around the stage.',
  },
  {
    id: 'exterior', number: 'II', title: 'Sails of Steel', color: '#4596ff',
    masthead: ['SAILS OF', 'STEEL'], essay: ['SHAPING', 'THE STEEL'],
    heading: 'A once-impossible build', poster: 'skin', detail: 'construction',
    lead: 'A wall of silver can look almost soft. Move along Grand Avenue and the folds slide past one another.',
    body: 'Light separates the broad sweeps of stainless steel into bright and dark planes. Up close, seams divide those sweeps into smaller panels. Both scales belong to the same surface.',
    close: 'The construction photograph catches a different building inside the familiar silhouette. Steel members cross the open air behind the places where the finished panels will meet.',
    model: 'The Exterior', hint: 'Turn the shells into the light and trace where one curved surface slips behind the next.',
  },
  {
    id: 'organ', number: 'III', title: 'Bouquet of Sound', color: '#ffa441',
    masthead: ['BOUQUET', 'OF SOUND'], essay: ['VOICING', 'THE ORGAN'],
    heading: 'Reinventing the organ', poster: 'organ', detail: 'stage',
    lead: 'Above the orchestra, a thicket of pipes leans into the room. What reads as a sculpture from a distance is also an instrument.',
    body: 'Gehry and organ designer Manuel Rosales worked together on its form. The timber pipes fan outward, with upright metal pipes visible between them. The organ stands on the central axis of the auditorium.',
    close: 'Seen from the stage, the long pipes reach toward the timber ceiling. Seen from the audience, their changing angles draw the eye back to the center of the hall.',
    model: 'The Organ', hint: 'Circle the pipework to separate the leaning wooden ranks from the upright metal pipes.',
  },
];

export const photo = key => import.meta.env.BASE_URL + 'photos/' + key + '.jpg';
