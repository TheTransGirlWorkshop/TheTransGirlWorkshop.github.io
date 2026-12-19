const roles=new Set(['Owner','Administrator','Moderator','Support','Staff','Developer']);
export const isStaff=role=>roles.has(role);
export function staffTag(role){if(!isStaff(role))return null;const tag=document.createElement('span');tag.className='tgw-staff-tag';tag.textContent='STAFF';tag.title='TGW Staff';tag.setAttribute('aria-label','TGW Staff');return tag;}
export function setStaffTag(name,role){name.querySelector(':scope > .tgw-staff-tag')?.remove();const tag=staffTag(role);if(tag)name.append(tag);}
