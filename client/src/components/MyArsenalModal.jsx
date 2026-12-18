import React from 'react';
import JutsuBookModal from './JutsuBookModal';

export default function MyArsenalModal(props) {
  return <JutsuBookModal {...props} arsenal onToggleSelectJutsu={props.onRemoveJutsu} />;
}
