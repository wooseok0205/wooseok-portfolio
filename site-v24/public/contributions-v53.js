// One layout for the three Contributions frames in Figma section 9253:9821.
(()=>{
  const projects={
    dadok:{title:'dadok Contributions',items:['UX/UI Design','Rental & Return Flow','Motion Design','Personalization']},
    'sea-life':{title:'Sea Life Contributions',items:['Project Planning','Brand Strategy','Landing Page Design','UI Design']},
    'youtube-music':{title:'Youtube Music Contributions',items:['Project Planning','Concept Development','UX/UI Design','Motion Design']}
  };
  class ProjectContributions extends HTMLElement{
    connectedCallback(){
      if(this.firstElementChild)return;
      const key=this.getAttribute('project'),project=projects[key];
      if(!project)return;
      const section=document.createElement('section');
      section.className='contributions53';
      section.setAttribute('aria-labelledby','contributions-'+key);
      const rule=document.createElement('div');
      rule.className='contributions53-rule';
      rule.setAttribute('aria-hidden','true');
      const logo=document.createElement('div');
      logo.className='contributions53-logo';
      logo.setAttribute('aria-hidden','true');
      // Reuse the original logo sources: their SHA-1 hashes match Figma exactly.
      ['a','a','b'].forEach((source,index)=>{
        const part=document.createElement('span'),image=document.createElement('img');
        part.className='contributions53-part contributions53-part-'+index;
        image.src='/assets/in-logo-'+source+'.png';
        image.alt='';
        image.decoding='async';
        part.append(image);logo.append(part);
      });
      const title=document.createElement('h2');
      title.className='contributions53-title';
      title.id='contributions-'+key;
      title.textContent=project.title;
      const text=document.createElement('div');
      text.className='contributions53-text';
      project.items.forEach(item=>{const line=document.createElement('p');line.textContent=item;text.append(line)});
      section.append(rule,logo,title,text);this.append(section);
    }
  }
  if(!customElements.get('project-contributions'))customElements.define('project-contributions',ProjectContributions);
})();
