    const stateRef = () => {
      const user = auth.currentUser;
      if (!user?.emailVerified) throw new Error('Нужно войти и подтвердить почту.');
      return firebase.firestore().collection('absurdState').doc(user.uid);
    };
    function polytechRef(collection) {
      const user = auth.currentUser;
      if (!user?.emailVerified) throw new Error('Подтверди почту в Absurd.');
      return firebase.firestore().collection(collection).doc(user.uid);
    }
    window.absurdPolytech = {
      centralUid: CENTRAL_BOT_UID,
      ownerUid: () => polytechRef('polytechLinks').id,
